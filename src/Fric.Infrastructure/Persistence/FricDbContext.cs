using Fric.Core.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Fric.Infrastructure.Persistence;

public class FricDbContext(DbContextOptions<FricDbContext> options) : IdentityDbContext<IdentityUser>(options)
{
    public DbSet<UserFinancialProfile> Profiles => Set<UserFinancialProfile>();
    public DbSet<FinancialGoal> Goals => Set<FinancialGoal>();
    public DbSet<PurchaseAnalysis> Purchases => Set<PurchaseAnalysis>();
    public DbSet<CooldownPurchase> Cooldowns => Set<CooldownPurchase>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<UserFinancialProfile>().HasIndex(x => x.UserId).IsUnique();
        builder.Entity<UserFinancialProfile>().HasOne<IdentityUser>().WithMany().HasForeignKey(x => x.UserId);
        builder.Entity<FinancialGoal>().HasIndex(x => x.UserId);
        builder.Entity<FinancialGoal>().HasOne<IdentityUser>().WithMany().HasForeignKey(x => x.UserId);
        builder.Entity<PurchaseAnalysis>().HasIndex(x => x.UserId);
        builder.Entity<PurchaseAnalysis>().HasOne<IdentityUser>().WithMany().HasForeignKey(x => x.UserId);
        builder.Entity<PurchaseAnalysis>().Property(x => x.Decision).HasConversion<string>();
        builder.Entity<PurchaseAnalysis>().Property(x => x.ImpactLevel).HasConversion<string>();
        builder.Entity<PurchaseAnalysis>().HasOne(x => x.Cooldown).WithOne()
            .HasForeignKey<CooldownPurchase>(x => x.PurchaseAnalysisId).OnDelete(DeleteBehavior.Cascade);
    }
}
