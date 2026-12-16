import { StatusCodes } from "http-status-codes";
import AppError from "../../errorHelpers/AppError";
import { AuditAction } from "../auditLog/auditLog.interface";
import { AuditLogServices } from "../auditLog/auditLog.service";
import { Project } from "../project/project.model";
import { Task } from "../task/task.model";
import { ISprint, SprintStatus } from "./sprint.interface";
import { Sprint } from "./sprint.model";

const createSprint = async (
  tenantId: string,
  actorId: string,
  payload: Partial<ISprint>
) => {
  const project = await Project.findOne({ _id: payload.projectId, tenantId });
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found in workspace");
  }

  return Sprint.create({
    ...payload,
    tenantId,
    createdBy: actorId,
    status: SprintStatus.PLANNED,
  });
};

const getProjectSprints = async (tenantId: string, projectId: string) => {
  const sprints = await Sprint.find({ tenantId, projectId }).sort({
    createdAt: -1,
  });

  const enriched = await Promise.all(
    sprints.map(async (sprint) => {
      const tasks = await Task.find({ tenantId, sprintId: sprint._id });
      const totalPoints = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      const donePoints = tasks
        .filter((t) => t.status === "DONE")
        .reduce((sum, t) => sum + (t.storyPoints || 0), 0);

      return {
        ...sprint.toObject(),
        taskCount: tasks.length,
        completedTaskCount: tasks.filter((t) => t.status === "DONE").length,
        totalPoints,
        donePoints,
      };
    })
  );

  return enriched;
};

const startSprint = async (
  tenantId: string,
  sprintId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const sprint = await Sprint.findOne({ _id: sprintId, tenantId });
  if (!sprint) {
    throw new AppError(StatusCodes.NOT_FOUND, "Sprint not found");
  }

  // Ensure only one active sprint per project
  const activeSprint = await Sprint.findOne({
    tenantId,
    projectId: sprint.projectId,
    status: SprintStatus.ACTIVE,
    _id: { $ne: sprintId },
  });
  if (activeSprint) {
    throw new AppError(
      StatusCodes.CONFLICT,
      `Sprint "${activeSprint.name}" is already active for this project`
    );
  }

  const tasks = await Task.find({ tenantId, sprintId: sprint._id });
  const committedPoints = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);

  sprint.status = SprintStatus.ACTIVE;
  sprint.startDate = sprint.startDate || new Date();
  sprint.endDate =
    sprint.endDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  sprint.committedPoints = committedPoints;
  await sprint.save();

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.SPRINT_STARTED,
    resourceType: "Sprint",
    resourceId: sprintId,
    summary: `Started sprint "${sprint.name}" with ${committedPoints} story points`,
  });

  return sprint;
};

const completeSprint = async (
  tenantId: string,
  sprintId: string,
  actor: { userId: string; name?: string; email: string }
) => {
  const sprint = await Sprint.findOne({ _id: sprintId, tenantId });
  if (!sprint) {
    throw new AppError(StatusCodes.NOT_FOUND, "Sprint not found");
  }

  const tasks = await Task.find({ tenantId, sprintId: sprint._id });
  const completedPoints = tasks
    .filter((t) => t.status === "DONE")
    .reduce((sum, t) => sum + (t.storyPoints || 0), 0);

  // Return incomplete tasks back to backlog
  await Task.updateMany(
    { tenantId, sprintId: sprint._id, status: { $ne: "DONE" } },
    { $unset: { sprintId: "" } }
  );

  sprint.status = SprintStatus.COMPLETED;
  sprint.completedAt = new Date();
  sprint.completedPoints = completedPoints;
  await sprint.save();

  await AuditLogServices.recordAuditLog({
    tenantId,
    actorId: actor.userId,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
    action: AuditAction.SPRINT_COMPLETED,
    resourceType: "Sprint",
    resourceId: sprintId,
    summary: `Completed sprint "${sprint.name}" (${completedPoints}/${sprint.committedPoints} pts delivered)`,
  });

  return sprint;
};

const getSprintBurndown = async (tenantId: string, sprintId: string) => {
  const sprint = await Sprint.findOne({ _id: sprintId, tenantId });
  if (!sprint) {
    throw new AppError(StatusCodes.NOT_FOUND, "Sprint not found");
  }

  const tasks = await Task.find({ tenantId, sprintId: sprint._id });
  const totalPoints = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
  const start = sprint.startDate ? new Date(sprint.startDate) : new Date();
  const end = sprint.endDate
    ? new Date(sprint.endDate)
    : new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);

  const totalDays = Math.max(
    1,
    Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
  );

  const points: Array<{
    day: string;
    idealRemaining: number;
    actualRemaining: number;
  }> = [];

  for (let i = 0; i <= totalDays; i++) {
    const dayDate = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const idealRemaining = Math.max(
      0,
      Math.round((totalPoints - (totalPoints / totalDays) * i) * 10) / 10
    );

    const completedByDay = tasks
      .filter(
        (t) =>
          t.status === "DONE" &&
          t.updatedAt &&
          new Date(t.updatedAt).getTime() <= dayDate.getTime()
      )
      .reduce((sum, t) => sum + (t.storyPoints || 0), 0);

    points.push({
      day: dayDate.toISOString().slice(0, 10),
      idealRemaining,
      actualRemaining: Math.max(0, totalPoints - completedByDay),
    });
  }

  return {
    sprint,
    totalPoints,
    completedPoints: tasks
      .filter((t) => t.status === "DONE")
      .reduce((sum, t) => sum + (t.storyPoints || 0), 0),
    burndown: points,
  };
};

export const SprintServices = {
  createSprint,
  getProjectSprints,
  startSprint,
  completeSprint,
  getSprintBurndown,
};
