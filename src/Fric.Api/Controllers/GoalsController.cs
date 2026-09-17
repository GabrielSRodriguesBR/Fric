using Fric.Core.DTOs;
using Fric.Core.Entities;
using Fric.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Fric.Api.Controllers;

[Authorize, Route("api/goals")]
public class GoalsController(IFinancialRepository repository) : UserController
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) => Ok((await repository.GetGoals(UserId, ct)).Select(x => x.ToResponse()));
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var goal = await repository.GetGoal(UserId, id, ct);
        return goal is null ? NotFound() : Ok(goal.ToResponse());
    }
    [HttpPost]
    public async Task<IActionResult> Create(GoalRequest request, CancellationToken ct)
    {
        var goal = new FinancialGoal { UserId = UserId };
        Apply(goal, request);
        repository.AddGoal(goal);
        await repository.Save(ct);
        return CreatedAtAction(nameof(Get), new { id = goal.Id }, goal.ToResponse());
    }
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, GoalRequest request, CancellationToken ct)
    {
        var goal = await repository.GetGoal(UserId, id, ct);
        if (goal is null) return NotFound();
        Apply(goal, request);
        await repository.Save(ct);
        return Ok(goal.ToResponse());
    }
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var goal = await repository.GetGoal(UserId, id, ct);
        if (goal is null) return NotFound();
        repository.RemoveGoal(goal);
        await repository.Save(ct);
        return NoContent();
    }
    private static void Apply(FinancialGoal goal, GoalRequest request)
    {
        goal.Name = request.Name.Trim();
        goal.TargetAmount = request.TargetAmount;
        goal.CurrentAmount = request.CurrentAmount;
        goal.MonthlyContribution = request.MonthlyContribution;
        goal.TargetDate = request.TargetDate;
        goal.UpdatedAt = DateTimeOffset.UtcNow;
    }
}
