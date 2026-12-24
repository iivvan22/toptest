using Npgsql;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod());
});
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "TopTest API", Version = "v1" });
    c.AddSecurityDefinition("AuthToken", new OpenApiSecurityScheme
    {
        Description = "Вставьте токен из /api/login",
        Name = "X-Auth-Token",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "AuthToken" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("AllowAll");
app.UseStaticFiles();
app.MapControllers();

app.Run("http://localhost:8000");
var connString = app.Configuration.GetConnectionString("DefaultConnection");
try
{
    using var conn = new NpgsqlConnection(connString);
    conn.Open();
    Console.WriteLine("УСПЕХ: Подключение к PostgreSQL установлено! Версия БД: " + conn.PostgreSqlVersion);
}
catch (Exception ex)
{
    Console.WriteLine("ОШИБКА подключения к PostgreSQL: " + ex.Message);
}

// Тестовый URL для проверки через браузер или Swagger
app.MapGet("/api/db-check", async () =>
{
    try
    {
        await using var conn = new NpgsqlConnection(connString);
        await conn.OpenAsync();
        await using var cmd = new NpgsqlCommand("SELECT version();", conn);
        var version = await cmd.ExecuteScalarAsync();
        return Results.Ok(new { status = "Connected", version });
    }
    catch (Exception ex)
    {
        return Results.Problem($"Ошибка подключения: {ex.Message}");
    }
});


app.UseCors(); // Обязательно до MapControllers!
app.MapControllers();
app.Run();