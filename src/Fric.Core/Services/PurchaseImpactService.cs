using Fric.Core.DTOs;
using Fric.Core.Entities;

namespace Fric.Core.Services;

public class PurchaseImpactService
{
    public PurchaseAnalysis Analyze(string userId, AnalyzeRequest request, UserFinancialProfile profile, FinancialGoal? goal)
    {
        if (profile.MonthlyNetIncome <= 0 || profile.MonthlyWorkHours <= 0)
            throw new InvalidOperationException("Atualize sua renda e suas horas trabalhadas antes de analisar.");
        var freeMoney = profile.MonthlyNetIncome - profile.FixedMonthlyExpenses - profile.CurrentInstallmentsTotal;
        decimal? percentage = freeMoney > 0 ? request.Price / freeMoney * 100 : null;
        var level = percentage switch
        {
            <= 10 => ImpactLevel.Low,
            <= 25 => ImpactLevel.Moderate,
            <= 50 => ImpactLevel.High,
            _ => ImpactLevel.VeryHigh
        };
        var installment = request.Price / request.InstallmentCount;
        return new PurchaseAnalysis
        {
            UserId = userId,
            ProductName = request.ProductName.Trim(),
            Price = request.Price,
            InstallmentCount = request.InstallmentCount,
            InstallmentValue = Round(installment),
            TotalMonthlyCommitment = Round(profile.CurrentInstallmentsTotal + (request.InstallmentCount > 1 ? installment : 0)),
            ImpactScore = Round(Math.Min(percentage ?? 100, 100)),
            ImpactLevel = level,
            FreeMoneyPercentage = percentage.HasValue ? Round(percentage.Value) : null,
            WorkHoursCost = Round(request.Price / (profile.MonthlyNetIncome / profile.MonthlyWorkHours)),
            IncomeCommitmentPercentage = Round(installment / profile.MonthlyNetIncome * 100),
            GoalId = goal?.Id,
            GoalName = goal?.Name,
            GoalDelayDays = goal?.MonthlyContribution > 0 ? Round(request.Price / goal.MonthlyContribution * 30) : null
        };
    }

    public void Decide(PurchaseAnalysis purchase, PurchaseDecision decision, int? hours = null)
    {
        if (purchase.Decision is PurchaseDecision.Purchased or PurchaseDecision.Cancelled)
            throw new InvalidOperationException("Esta decisão já foi registrada.");
        if (purchase.Cooldown?.CooldownUntil > DateTimeOffset.UtcNow)
            throw new InvalidOperationException("Sua pausa ainda está em andamento.");
        if (decision == PurchaseDecision.CoolingDown)
        {
            if (hours is not (24 or 48 or 72 or 168)) throw new InvalidOperationException("Escolha um prazo válido.");
            purchase.Cooldown ??= new CooldownPurchase();
            purchase.Cooldown.CreatedAt = DateTimeOffset.UtcNow;
            purchase.Cooldown.CooldownUntil = DateTimeOffset.UtcNow.AddHours(hours.Value);
        }
        else purchase.Cooldown = null;
        purchase.Decision = decision;
    }

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
