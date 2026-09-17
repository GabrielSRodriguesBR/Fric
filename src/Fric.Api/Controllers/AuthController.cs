using Fric.Core.DTOs;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Fric.Api.Controllers;

[ApiController, Route("api/auth"), EnableRateLimiting("auth")]
public class AuthController(UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn, TokenService tokens) : ControllerBase
{
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var user = new IdentityUser { UserName = request.Email.Trim(), Email = request.Email.Trim() };
        var result = await users.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            return BadRequest(new
            {
                title = "Não foi possível criar a conta. Verifique o e-mail e a senha.",
                errors = new Dictionary<string, string[]> { ["email"] = ["Confira o e-mail informado ou entre com sua conta existente."] }
            });
        return Ok(tokens.Create(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is null) return Unauthorized(new { title = "E-mail ou senha incorretos." });
        var result = await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (!result.Succeeded) return Unauthorized(new { title = "E-mail ou senha incorretos, ou acesso temporariamente bloqueado." });
        return Ok(tokens.Create(user));
    }
}
