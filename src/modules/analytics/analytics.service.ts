import { Membership } from "../membership/membership.model";
import { Project } from "../project/project.model";
import { SprintStatus } from "../sprint/sprint.interface";
import { Sprint } from "../sprint/sprint.model";
import { Task } from "../task/task.model";
import { TimeLog } from "../timeLog/timeLog.model";

const getExecutiveAnalytics = async (tenantId: string) => {
  const [projects, tasks, sprints, memberships, timeLogs] = await Promise.all([
    Project.find({ tenantId }),
    Task.find({ tenantId }).populate("assigneeId", "name email avatar"),
    Sprint.find({ tenantId }).sort({ createdAt: 1 }),
    Membership.find({ tenantId, status: "ACTIVE" }).populate(
      "userId",
      "name email avatar jobTitle"
    ),
    TimeLog.find({ tenantId }),
  ]);

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "DONE").length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < now
  );

  // Status distribution
  const statusDistribution: Record<string, number> = {};
  tasks.forEach((t) => {
    statusDistribution[t.status] = (statusDistribution[t.status] || 0) + 1;
  });

  // Velocity per sprint
  const velocityHistory = sprints
    .filter((s) => s.status === SprintStatus.COMPLETED || s.status === SprintStatus.ACTIVE)
    .slice(-6)
    .map((s) => ({
      sprintName: s.name,
      status: s.status,
      committedPoints: s.committedPoints,
      completedPoints: s.completedPoints,
    }));

  // Member workload balance (burnout detection)
  const workloadBalance = memberships.map((m) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userDoc = m.userId as any;
    const userId = userDoc?._id?.toString();
    const assignedTasks = tasks.filter(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (t) => (t.assigneeId as any)?._id?.toString() === userId && t.status !== "DONE"
    );
    const assignedPoints = assignedTasks.reduce(
      (sum, t) => sum + (t.storyPoints || 0),
      0
    );
    const estimatedHours = assignedTasks.reduce(
      (sum, t) => sum + (t.estimatedHours || (t.storyPoints || 1) * 2),
      0
    );
    const loggedMinutes = timeLogs
      .filter((l) => l.userId.toString() === userId)
      .reduce((sum, l) => sum + l.durationMinutes, 0);

    const utilizationPct = Math.round(
      (estimatedHours / Math.max(1, m.weeklyCapacityHours || 40)) * 100
    );

    return {
      userId,
      name: userDoc?.name || "Member",
      email: userDoc?.email || "",
      role: m.role,
      activeTasks: assignedTasks.length,
      assignedPoints,
      estimatedHours,
      loggedHours: Math.round((loggedMinutes / 60) * 10) / 10,
      weeklyCapacityHours: m.weeklyCapacityHours || 40,
      utilizationPct,
      burnoutRisk:
        utilizationPct > 100 ? "HIGH" : utilizationPct > 80 ? "MODERATE" : "HEALTHY",
    };
  });

  const billableMinutes = timeLogs
    .filter((l) => l.isBillable)
    .reduce((sum, l) => sum + l.durationMinutes, 0);
  const nonBillableMinutes = timeLogs
    .filter((l) => !l.isBillable)
    .reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalBillableRevenue = timeLogs.reduce(
    (sum, l) => sum + (l.billableAmount || 0),
    0
  );

  return {
    kpis: {
      totalProjects: projects.length,
      activeProjects: projects.filter((p) => p.status === "ACTIVE").length,
      totalTasks,
      completedTasks,
      completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      overdueCount: overdueTasks.length,
      teamSize: memberships.length,
      billableHours: Math.round((billableMinutes / 60) * 10) / 10,
      nonBillableHours: Math.round((nonBillableMinutes / 60) * 10) / 10,
      totalBillableRevenue: Math.round(totalBillableRevenue * 100) / 100,
    },
    statusDistribution,
    velocityHistory,
    workloadBalance,
    overdueTasks: overdueTasks.slice(0, 10).map((t) => ({
      _id: t._id,
      issueKey: t.issueKey,
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate,
      status: t.status,
    })),
  };
};

export const AnalyticsServices = {
  getExecutiveAnalytics,
};
