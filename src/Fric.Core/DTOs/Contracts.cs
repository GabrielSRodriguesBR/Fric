using Fric.Core.Entities;

namespace Fric.Core.DTOs;

public record RegisterRequest(string Email, string Password, string ConfirmPassword);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string Token, DateTimeOffset ExpiresAt, string Email);
public record ProfileRequest(decimal MonthlyNetIncome, decimal MonthlyWorkHours, decimal CurrentBalance,
    decimal FixedMonthlyExpenses, decimal CurrentInstallmentsTotal);
public record ProfileResponse(int Id, decimal MonthlyNetIncome, decimal MonthlyWorkHours, decimal CurrentBalance,
    decimal FixedMonthlyExpenses, decimal CurrentInstallmentsTotal, decimal FreeMoney);
public record GoalRequest(string Name, decimal TargetAmount, decimal CurrentAmount, decimal MonthlyContribution, DateOnly? TargetDate);
public record GoalResponse(int Id, string Name, decimal TargetAmount, decimal CurrentAmount, decimal MonthlyContribution, DateOnly? TargetDate);
public record AnalyzeRequest(string ProductName, decimal Price, int InstallmentCount, int? GoalId);
public record CooldownRequest(int Hours);
public record InstallmentResponse(int Count, decimal Value);
public record GoalImpactResponse(string GoalName, decimal? EstimatedDelayDays);
public record PurchaseResponse(int Id, string ProductName, decimal Price, decimal ImpactScore, ImpactLevel ImpactLevel,
    decimal? FreeMoneyPercentage, decimal WorkHoursCost, decimal IncomeCommitmentPercentage,
    decimal TotalMonthlyCommitment, InstallmentResponse Installment, GoalImpactResponse? GoalImpact,
    DateTimeOffset CreatedAt, PurchaseDecision Decision, DateTimeOffset? CooldownUntil);

public static class Responses
{
    public static ProfileResponse ToResponse(this UserFinancialProfile p) => new(p.Id, p.MonthlyNetIncome,
        p.MonthlyWorkHours, p.CurrentBalance, p.FixedMonthlyExpenses, p.CurrentInstallmentsTotal,
        p.MonthlyNetIncome - p.FixedMonthlyExpenses - p.CurrentInstallmentsTotal);
    public static GoalResponse ToResponse(this FinancialGoal g) => new(g.Id, g.Name, g.TargetAmount,
        g.CurrentAmount, g.MonthlyContribution, g.TargetDate);
    public static PurchaseResponse ToResponse(this PurchaseAnalysis p) => new(p.Id, p.ProductName, p.Price,
        p.ImpactScore, p.ImpactLevel, p.FreeMoneyPercentage, p.WorkHoursCost, p.IncomeCommitmentPercentage,
        p.TotalMonthlyCommitment, new(p.InstallmentCount, p.InstallmentValue),
        p.GoalName is null ? null : new(p.GoalName, p.GoalDelayDays), p.CreatedAt, p.Decision, p.Cooldown?.CooldownUntil);
}
