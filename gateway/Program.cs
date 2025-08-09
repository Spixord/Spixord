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
        policy.WithOrigins("http://localhost:5173","http://frontend:5173","http://localhost:80","http://localhost")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services
    .AddGraphQLServer()
    .AddType<GenericScalarType>()
    .AddType<JsonStringType>();

builder.Services.AddHttpContextAccessor();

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

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var context = _httpContextAccessor.HttpContext;

        // Forward Authorization header if available
        if (context?.Request.Headers.TryGetValue("Authorization", out var authHeader) == true)
        {
            request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", authHeader.ToString());
        }

        // Forward CSRF token header if available
        if (context?.Request.Headers.TryGetValue("X-CSRFToken", out var csrfHeader) == true)
        {
            request.Headers.Add("X-CSRFToken", csrfHeader.ToString());
        }

        // Forward cookies from the incoming request to the outgoing request to the backend
        if (context?.Request.Headers.TryGetValue("Cookie", out var cookies) == true)
        {
            request.Headers.Add("Cookie", cookies.ToString());
        }

        // Call the backend service
        var response = await base.SendAsync(request, cancellationToken);

        // Forward Set-Cookie headers from backend to the frontend
        if (response.Headers.Contains("Set-Cookie"))
        {
            var cookiesToForward = response.Headers.GetValues("Set-Cookie");
            foreach (var cookie in cookiesToForward)
            {
                // Ensure Set-Cookie headers are forwarded as is to the frontend
                context.Response.Headers.Append("Set-Cookie", cookie);
            }
        }

        return response;
    }
}

