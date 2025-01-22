using HotChocolate.AspNetCore;
using HotChocolate.Execution;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using HotChocolate.Fusion;

var MyAllowSpecificOrigins = "_AllowFrontendOrigins";
var builder = WebApplication.CreateBuilder(args);

// Configure HttpClient
builder.Services.AddHttpClient("Fusion", client =>
{
    // Base configuration if needed
}).AddHttpMessageHandler(sp => new AuthorizationHandler(sp.GetRequiredService<IHttpContextAccessor>()));

builder.Services.AddCors(options =>
{
    options.AddPolicy(name: MyAllowSpecificOrigins, policy =>
    {
        policy.WithOrigins("http://localhost:3000")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services
    .AddGraphQLServer()
    .AddType<GenericScalarType>();

builder.Services.AddHttpContextAccessor(); // Correct usage

// Configure Fusion Gateway
builder.Services
    .AddFusionGatewayServer()
    .ConfigureFromFile("./gateway.fgp");

var app = builder.Build();
app.UseCors(MyAllowSpecificOrigins);
app.MapGraphQL();
app.RunWithGraphQLCommands(args);

public class AuthorizationHandler : DelegatingHandler
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public AuthorizationHandler(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        // Get the Authorization header from the incoming request
        var context = _httpContextAccessor.HttpContext;
        if (context?.Request.Headers.TryGetValue("Authorization", out var authHeader) == true)
        {
            request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", authHeader.ToString());
        }

        return base.SendAsync(request, cancellationToken);
    }
}
