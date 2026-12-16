import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { emitToProjectRoom, emitToTenantRoom } from "../../config/socket";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { NotificationServices } from "../notification/notification.service";
import { Project } from "../project/project.model";
import { ITask } from "./task.interface";
import { Task } from "./task.model";

const extractMentions = (body: string): string[] => {
  const matches = body.match(/@([a-zA-Z0-9._-]+)/g);
  return matches ? Array.from(new Set(matches.map((m) => m.slice(1)))) : [];
};

const assertNoUnresolvedBlockers = async (
  tenantId: string,
  taskIssueKey: string,
  targetStatus: string,
  blockerIds: Types.ObjectId[]
) => {
  if (targetStatus === "BACKLOG" || !blockerIds.length) {
    return;
  }

  const unresolvedBlockers = await Task.find({
    _id: { $in: blockerIds },
    tenantId,
    status: { $ne: "DONE" },
  }).select("issueKey title status");

  if (unresolvedBlockers.length > 0) {
    const blockerList = unresolvedBlockers
      .map((b) => `${b.issueKey} (${b.status})`)
      .join(", ");
    throw new AppError(
      StatusCodes.CONFLICT,
      `Cannot move ${taskIssueKey} to ${targetStatus}: blocked by unresolved task(s) ${blockerList}`
    );
  }
};

const createTask = async (
  tenantId: string,
  actor: { userId: string; name?: string; email: string },
  payload: Partial<ITask> & { projectId: string }
) => {
  const project = await Project.findOneAndUpdate(
    { _id: payload.projectId, tenantId },
    { $inc: { taskCounter: 1 } },
    { new: true }
  );

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in workspace");
  }

  const targetStatus = (payload.status || "BACKLOG").toUpperCase();
  const column = project.columns.find((c) => c.key === targetStatus);
  if (column?.isLocked) {
    throw new AppError(
      StatusCodes.LOCKED,
      `Column "${column.label}" is locked and cannot accept new tasks`
    );
  }
  if (column && column.wipLimit > 0) {
    const currentCount = await Task.countDocuments({
      tenantId,
      projectId: project._id,
      status: targetStatus,
    });
    if (currentCount >= column.wipLimit) {
      throw new AppError(
        StatusCodes.CONFLICT,
        `WIP limit (${column.wipLimit}) reached for column "${column.label}"`
      );
    }
  }

  const issueKey = `${project.key}-${project.taskCounter}`;
  const order = await Task.countDocuments({
    tenantId,
    projectId: project._id,
    status: targetStatus,
  });

  const task = await Task.create({
    ...payload,
    tenantId,
    projectId: project._id,
    issueKey,
    status: targetStatus,
    order,
    reporterId: actor.userId,
    sprintId: payload.sprintId || undefined,
    parentId: payload.parentId || undefined,
    assigneeId: payload.assigneeId || undefined,
  });

  const populated = await Task.findById(task._id)
    .populate("assigneeId", "name email avatar")
    .populate("reporterId", "name email avatar")
    .populate("parentId", "issueKey title type");

  emitToProjectRoom(tenantId, project._id.toString(), "task:created", populated);

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.TASK_CREATED,
    resourceType: "Task",
    resourceId: task._id.toString(),
    summary: `Created ${task.type} ${task.issueKey}: ${task.title}`,
  });

  await NotificationServices.dispatchEvent(tenantId, "task.created", {
    taskId: task._id.toString(),
    issueKey: task.issueKey,
    title: task.title,
    projectId: project._id.toString(),
    assigneeId: task.assigneeId?.toString(),
    actorName: actor.name || actor.email,
  });

  return populated;
};

const getProjectTasks = async (
  tenantId: string,
  projectId: string,
  query: Record<string, string>
) => {
  const filter: Record<string, unknown> = { tenantId, projectId };
  if (query.sprintId === "backlog") {
    filter.sprintId = { $exists: false };
  } else if (query.sprintId) {
    filter.sprintId = query.sprintId;
  }
  if (query.status) filter.status = query.status.toUpperCase();
  if (query.type) filter.type = query.type.toUpperCase();
  if (query.priority) filter.priority = query.priority.toUpperCase();
  if (query.assigneeId) filter.assigneeId = query.assigneeId;
  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: "i" } },
      { issueKey: { $regex: query.search, $options: "i" } },
    ];
  }

  return Task.find(filter)
    .populate("assigneeId", "name email avatar")
    .populate("reporterId", "name email avatar")
    .populate("parentId", "issueKey title type")
    .populate("blocks", "issueKey title status")
    .populate("isBlockedBy", "issueKey title status")
    .sort({ order: 1, createdAt: -1 });
};

const updateTask = async (
  tenantId: string,
  taskId: string,
  payload: Partial<ITask>
) => {
  const existing = await Task.findOne({ _id: taskId, tenantId });
  if (!existing) {
    throw new AppError(StatusCodes.NOT_FOUND, "Task not found in this workspace");
  }

  // Prevent self-referencing dependencies
  if (
    payload.blocks?.some((id) => id.toString() === taskId) ||
    payload.isBlockedBy?.some((id) => id.toString() === taskId)
  ) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "A task cannot block or be blocked by itself"
    );
  }

  // Enforce blocking dependency validation when changing status via updateTask
  if (payload.status) {
    const nextStatus = payload.status.toUpperCase();
    const blockerIds = (payload.isBlockedBy ?? existing.isBlockedBy).map(
      (id) => new Types.ObjectId(id.toString())
    );
    await assertNoUnresolvedBlockers(
      tenantId,
      existing.issueKey,
      nextStatus,
      blockerIds
    );
    payload.status = nextStatus;
  }

  const task = await Task.findOneAndUpdate(
    { _id: taskId, tenantId },
    payload,
    { new: true, runValidators: true }
  )
    .populate("assigneeId", "name email avatar")
    .populate("reporterId", "name email avatar")
    .populate("parentId", "issueKey title type")
    .populate("blocks", "issueKey title status")
    .populate("isBlockedBy", "issueKey title status");

  if (!task) {
    throw new AppError(StatusCodes.NOT_FOUND, "Task not found in this workspace");
  }

  emitToProjectRoom(tenantId, task.projectId.toString(), "task:updated", task);
  return task;
};

const moveTask = async (
  tenantId: string,
  taskId: string,
  actor: { userId: string; name?: string; email: string },
  payload: { status: string; order: number; sprintId?: string | null }
) => {
  const task = await Task.findOne({ _id: taskId, tenantId });
  if (!task) {
    throw new AppError(StatusCodes.NOT_FOUND, "Task not found");
  }

  const targetStatus = payload.status.toUpperCase();
  const previousStatus = task.status;

  if (targetStatus !== previousStatus) {
    const project = await Project.findOne({ _id: task.projectId, tenantId });
    const sourceColumn = project?.columns.find((c) => c.key === previousStatus);
    const targetColumn = project?.columns.find((c) => c.key === targetStatus);

    if (sourceColumn?.isLocked) {
      throw new AppError(
        StatusCodes.LOCKED,
        `Column "${sourceColumn.label}" is locked; tasks cannot be moved out of it`
      );
    }

    if (targetColumn?.isLocked) {
      throw new AppError(
        StatusCodes.LOCKED,
        `Column "${targetColumn.label}" is locked; tasks cannot be moved into it`
      );
    }

    await assertNoUnresolvedBlockers(
      tenantId,
      task.issueKey,
      targetStatus,
      task.isBlockedBy
    );

    if (targetColumn && targetColumn.wipLimit > 0) {
      const currentCount = await Task.countDocuments({
        tenantId,
        projectId: task.projectId,
        status: targetStatus,
        _id: { $ne: task._id },
      });
      if (currentCount >= targetColumn.wipLimit) {
        throw new AppError(
          StatusCodes.CONFLICT,
          `WIP limit (${targetColumn.wipLimit}) exceeded in "${targetColumn.label}" column`
        );
      }
    }
  }

  task.status = targetStatus;
  task.order = payload.order;
  if (payload.sprintId !== undefined) {
    task.sprintId = payload.sprintId
      ? new Types.ObjectId(payload.sprintId)
      : undefined;
  }
  await task.save();

  const populated = await Task.findById(task._id)
    .populate("assigneeId", "name email avatar")
    .populate("reporterId", "name email avatar")
    .populate("parentId", "issueKey title type");

  emitToProjectRoom(tenantId, task.projectId.toString(), "task:moved", {
    task: populated,
    fromStatus: previousStatus,
    toStatus: targetStatus,
    movedBy: actor.name || actor.email,
  });

  if (previousStatus !== targetStatus) {
    await AuditLogServices.recordAuditLog({
      tenantId,
      actorId: actor.userId,
      actorName: actor.name || actor.email,
      actorEmail: actor.email,
      action: AuditAction.TASK_MOVED,
      resourceType: "Task",
      resourceId: taskId,
      summary: `Moved ${task.issueKey} from ${previousStatus} to ${targetStatus}`,
    });

    await NotificationServices.dispatchEvent(tenantId, "task.moved", {
      taskId: task._id.toString(),
      issueKey: task.issueKey,
      fromStatus: previousStatus,
      toStatus: targetStatus,
      movedBy: actor.name || actor.email,
    });
  }

  return populated;
};

const addComment = async (
  tenantId: string,
  taskId: string,
  actor: { userId: string; name?: string; email: string },
  body: string
) => {
  const task = await Task.findOne({ _id: taskId, tenantId });
  if (!task) {
    throw new AppError(StatusCodes.NOT_FOUND, "Task not found");
  }

  const mentions = extractMentions(body);
  const newComment = {
    authorId: new Types.ObjectId(actor.userId),
    authorName: actor.name || actor.email,
    body,
    mentions,
    createdAt: new Date(),
  };

  task.comments.push(newComment);
  await task.save();

  const savedComment = task.comments[task.comments.length - 1];

  emitToProjectRoom(tenantId, task.projectId.toString(), "task:commented", {
    taskId: task._id.toString(),
    issueKey: task.issueKey,
    comment: savedComment,
  });

  if (mentions.length > 0) {
    emitToTenantRoom(tenantId, "mention:alert", {
      taskId: task._id.toString(),
      issueKey: task.issueKey,
      mentions,
      authorName: actor.name || actor.email,
      excerpt: body.slice(0, 120),
    });
  }

  return savedComment;
};

const deleteTask = async (
  tenantId: string,
  taskId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const task = await Task.findOneAndDelete({ _id: taskId, tenantId });
  if (!task) {
    throw new AppError(StatusCodes.NOT_FOUND, "Task not found");
  }

  emitToProjectRoom(tenantId, task.projectId.toString(), "task:deleted", {
    taskId,
    issueKey: task.issueKey,
  });

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.TASK_DELETED,
    resourceType: "Task",
    resourceId: taskId,
    summary: `Deleted task ${task.issueKey}: ${task.title}`,
  });

  return { deleted: true };
};

export const TaskServices = {
  createTask,
  getProjectTasks,
  updateTask,
  moveTask,
  addComment,
  deleteTask,
};
