using Npgsql;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Подключение PostgreSQL
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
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
var app = builder.Build();
app.UseStaticFiles();

// Тестовый URL для проверки через браузер или Swagger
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

// Эта строка всегда должна быть самой последней в файле!
app.Run();