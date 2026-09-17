export interface ProfileInput {
  monthlyNetIncome: number;
  monthlyWorkHours: number;
  currentBalance: number;
  fixedMonthlyExpenses: number;
  currentInstallmentsTotal: number;
}
export interface Profile extends ProfileInput {
  id: number;
  freeMoney: number;
}
export interface GoalInput {
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  targetDate: string | null;
}
export interface Goal extends GoalInput {
  id: number;
}
export type ImpactLevel = "Low" | "Moderate" | "High" | "VeryHigh";
export type Decision = "Pending" | "Purchased" | "Cancelled" | "CoolingDown";
export interface Purchase {
  id: number;
  productName: string;
  price: number;
  impactScore: number;
  impactLevel: ImpactLevel;
  freeMoneyPercentage: number | null;
  workHoursCost: number;
  incomeCommitmentPercentage: number;
  totalMonthlyCommitment: number;
  installment: { count: number; value: number };
  goalImpact: { goalName: string; estimatedDelayDays: number | null } | null;
  createdAt: string;
  decision: Decision;
  cooldownUntil: string | null;
}
export interface AuthResponse {
  token: string;
  expiresAt: string;
  email: string;
}
