using FluentValidation;
using Fric.Core.DTOs;

namespace Fric.Core.Validation;

public class RegisterValidator : AbstractValidator<RegisterRequest>
{
    public RegisterValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(254).WithMessage("Informe um e-mail válido.");
        RuleFor(x => x.Password).NotEmpty().MinimumLength(8).MaximumLength(128).WithMessage("Use uma senha entre 8 e 128 caracteres.");
        RuleFor(x => x.ConfirmPassword).Equal(x => x.Password).WithMessage("As senhas devem ser iguais.");
    }
}
public class LoginValidator : AbstractValidator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(254);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(128);
    }
}
public class ProfileValidator : AbstractValidator<ProfileRequest>
{
    public ProfileValidator()
    {
        RuleFor(x => x.MonthlyNetIncome).InclusiveBetween(0.01m, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.MonthlyWorkHours).InclusiveBetween(0.01m, 744m).PrecisionScale(5, 2, true);
        RuleFor(x => x.CurrentBalance).InclusiveBetween(0, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.FixedMonthlyExpenses).InclusiveBetween(0, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.CurrentInstallmentsTotal).InclusiveBetween(0, 1_000_000_000m).PrecisionScale(12, 2, true);
    }
}
public class GoalValidator : AbstractValidator<GoalRequest>
{
    public GoalValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.TargetAmount).InclusiveBetween(0.01m, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.CurrentAmount).InclusiveBetween(0, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.MonthlyContribution).InclusiveBetween(0, 1_000_000_000m).PrecisionScale(12, 2, true);
    }
}
public class AnalyzeValidator : AbstractValidator<AnalyzeRequest>
{
    public AnalyzeValidator()
    {
        RuleFor(x => x.ProductName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Price).InclusiveBetween(0.01m, 1_000_000_000m).PrecisionScale(12, 2, true);
        RuleFor(x => x.InstallmentCount).InclusiveBetween(1, 360);
        RuleFor(x => x.GoalId).GreaterThan(0).When(x => x.GoalId.HasValue);
    }
}
public class CooldownValidator : AbstractValidator<CooldownRequest>
{
    public CooldownValidator() => RuleFor(x => x.Hours).Must(x => x is 24 or 48 or 72 or 168)
        .WithMessage("Escolha 24, 48, 72 horas ou 7 dias.");
}
