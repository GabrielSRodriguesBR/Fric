using Fric.Core.Entities;

namespace Fric.Core.Interfaces;

public interface IFinancialRepository
{
    Task<UserFinancialProfile?> GetProfile(string userId, CancellationToken ct);
    Task<List<FinancialGoal>> GetGoals(string userId, CancellationToken ct);
    Task<FinancialGoal?> GetGoal(string userId, int id, CancellationToken ct);
    Task<List<PurchaseAnalysis>> GetPurchases(string userId, CancellationToken ct);
    Task<PurchaseAnalysis?> GetPurchase(string userId, int id, CancellationToken ct);
    void AddProfile(UserFinancialProfile profile);
    void AddGoal(FinancialGoal goal);
    void RemoveGoal(FinancialGoal goal);
    void AddPurchase(PurchaseAnalysis purchase);
    Task Save(CancellationToken ct);
}
