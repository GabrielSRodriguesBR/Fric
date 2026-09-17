using Fric.Core.DTOs;
using Fric.Core.Entities;
using Fric.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fric.Api.Controllers;

[Authorize, Route("api/profile")]
public class ProfileController(IFinancialRepository repository) : UserController
{
    [HttpGet]
    public async Task<ActionResult<ProfileResponse>> Get(CancellationToken ct)
    {
        var profile = await repository.GetProfile(UserId, ct);
        return profile is null ? NotFound() : Ok(profile.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<ProfileResponse>> Create(ProfileRequest request, CancellationToken ct)
    {
        if (await repository.GetProfile(UserId, ct) is not null)
            return Conflict(new { title = "Seu perfil já existe. Use a edição do perfil." });
        var profile = new UserFinancialProfile { UserId = UserId };
        Apply(profile, request);
        repository.AddProfile(profile);
        await repository.Save(ct);
        return Created("/api/profile", profile.ToResponse());
    }

    [HttpPut]
    public async Task<ActionResult<ProfileResponse>> Update(ProfileRequest request, CancellationToken ct)
    {
        var profile = await repository.GetProfile(UserId, ct);
        if (profile is null) return NotFound();
        Apply(profile, request);
        await repository.Save(ct);
        return Ok(profile.ToResponse());
    }

    private static void Apply(UserFinancialProfile profile, ProfileRequest request)
    {
        profile.MonthlyNetIncome = request.MonthlyNetIncome;
        profile.MonthlyWorkHours = request.MonthlyWorkHours;
        profile.CurrentBalance = request.CurrentBalance;
        profile.FixedMonthlyExpenses = request.FixedMonthlyExpenses;
        profile.CurrentInstallmentsTotal = request.CurrentInstallmentsTotal;
        profile.UpdatedAt = DateTimeOffset.UtcNow;
    }
}
