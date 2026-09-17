using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Fric.Infrastructure.Persistence;

public class FricDbContextFactory : IDesignTimeDbContextFactory<FricDbContext>
{
    public FricDbContext CreateDbContext(string[] args) => new(new DbContextOptionsBuilder<FricDbContext>()
        .UseSqlite(Environment.GetEnvironmentVariable("ConnectionStrings__Default") ?? "Data Source=data/fric.db").Options);
}
