using Fric.Core.Entities;
using Fric.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Fric.Infrastructure.Persistence;

public class FinancialRepository(FricDbContext db) : IFinancialRepository
{
    public Task<UserFinancialProfile?> GetProfile(string userId, CancellationToken ct) => db.Profiles.SingleOrDefaultAsync(x => x.UserId == userId, ct);
    public Task<List<FinancialGoal>> GetGoals(string userId, CancellationToken ct) => db.Goals.Where(x => x.UserId == userId).OrderByDescending(x => x.Id).ToListAsync(ct);
    public Task<FinancialGoal?> GetGoal(string userId, int id, CancellationToken ct) => db.Goals.SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, ct);
    public Task<List<PurchaseAnalysis>> GetPurchases(string userId, CancellationToken ct) => db.Purchases.Include(x => x.Cooldown).Where(x => x.UserId == userId).OrderByDescending(x => x.Id).ToListAsync(ct);
    public Task<PurchaseAnalysis?> GetPurchase(string userId, int id, CancellationToken ct) => db.Purchases.Include(x => x.Cooldown).SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, ct);
    public void AddProfile(UserFinancialProfile profile) => db.Profiles.Add(profile);
    public void AddGoal(FinancialGoal goal) => db.Goals.Add(goal);
    public void RemoveGoal(FinancialGoal goal) => db.Goals.Remove(goal);
    public void AddPurchase(PurchaseAnalysis purchase) => db.Purchases.Add(purchase);
    public Task Save(CancellationToken ct) => db.SaveChangesAsync(ct);
}
