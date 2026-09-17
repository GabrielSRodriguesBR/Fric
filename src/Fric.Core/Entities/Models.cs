namespace Fric.Core.Entities;

public enum ImpactLevel { Low, Moderate, High, VeryHigh }
public enum PurchaseDecision { Pending, Purchased, Cancelled, CoolingDown }

public class UserFinancialProfile
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public decimal MonthlyNetIncome { get; set; }
    public decimal MonthlyWorkHours { get; set; }
    public decimal CurrentBalance { get; set; }
    public decimal FixedMonthlyExpenses { get; set; }
    public decimal CurrentInstallmentsTotal { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class FinancialGoal
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string Name { get; set; } = "";
    public decimal TargetAmount { get; set; }
    public decimal CurrentAmount { get; set; }
    public decimal MonthlyContribution { get; set; }
    public DateOnly? TargetDate { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class PurchaseAnalysis
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string ProductName { get; set; } = "";
    public decimal Price { get; set; }
    public int InstallmentCount { get; set; }
    public decimal InstallmentValue { get; set; }
    public decimal TotalMonthlyCommitment { get; set; }
    public decimal ImpactScore { get; set; }
    public ImpactLevel ImpactLevel { get; set; }
    public decimal WorkHoursCost { get; set; }
    public decimal? FreeMoneyPercentage { get; set; }
    public decimal IncomeCommitmentPercentage { get; set; }
    public int? GoalId { get; set; }
    public string? GoalName { get; set; }
    public decimal? GoalDelayDays { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public PurchaseDecision Decision { get; set; }
    public CooldownPurchase? Cooldown { get; set; }
}

public class CooldownPurchase
{
    public int Id { get; set; }
    public int PurchaseAnalysisId { get; set; }
    public DateTimeOffset CooldownUntil { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
