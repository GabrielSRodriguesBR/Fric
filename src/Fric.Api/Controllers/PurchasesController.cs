using Fric.Core.DTOs;
using Fric.Core.Entities;
using Fric.Core.Interfaces;
using Fric.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fric.Api.Controllers;

[Authorize, Route("api/purchases")]
public class PurchasesController(IFinancialRepository repository, PurchaseImpactService impact) : UserController
{
    [HttpPost("analyze")]
    public async Task<IActionResult> Analyze(AnalyzeRequest request, CancellationToken ct)
    {
        var profile = await repository.GetProfile(UserId, ct);
        if (profile is null) return Conflict(new { title = "Complete seu perfil financeiro antes de analisar." });
        FinancialGoal? goal = null;
        if (request.GoalId.HasValue)
        {
            goal = await repository.GetGoal(UserId, request.GoalId.Value, ct);
            if (goal is null) return NotFound(new { title = "Meta não encontrada." });
        }
        var purchase = impact.Analyze(UserId, request, profile, goal);
        repository.AddPurchase(purchase);
        await repository.Save(ct);
        return CreatedAtAction(nameof(Get), new { id = purchase.Id }, purchase.ToResponse());
    }
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) => Ok((await repository.GetPurchases(UserId, ct)).Select(x => x.ToResponse()));
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var purchase = await repository.GetPurchase(UserId, id, ct);
        return purchase is null ? NotFound() : Ok(purchase.ToResponse());
    }
    [HttpPost("{id:int}/purchase")]
    public Task<IActionResult> Purchase(int id, CancellationToken ct) => Decide(id, PurchaseDecision.Purchased, null, ct);
    [HttpPost("{id:int}/cancel")]
    public Task<IActionResult> Cancel(int id, CancellationToken ct) => Decide(id, PurchaseDecision.Cancelled, null, ct);
    [HttpPost("{id:int}/cooldown")]
    public Task<IActionResult> Cooldown(int id, CooldownRequest request, CancellationToken ct) => Decide(id, PurchaseDecision.CoolingDown, request.Hours, ct);

    private async Task<IActionResult> Decide(int id, PurchaseDecision decision, int? hours, CancellationToken ct)
    {
        var purchase = await repository.GetPurchase(UserId, id, ct);
        if (purchase is null) return NotFound();
        try { impact.Decide(purchase, decision, hours); }
        catch (InvalidOperationException error) { return Conflict(new { title = error.Message }); }
        await repository.Save(ct);
        return Ok(purchase.ToResponse());
    }
}
