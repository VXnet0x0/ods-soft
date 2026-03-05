using System;
using System.Windows.Forms;
using System.Net.Http;
using System.Text.Json;
using System.Collections.Generic;
using System.IO;

namespace ODSChat
{
    static class Program
    {
        // Global HTTP Client
        public static HttpClient httpClient = new HttpClient();
        
        // API Configuration
        public static string ServerUrl = "http://localhost:3000";
        public static string CurrentToken = null;
        public static string CurrentUsername = null;
        
        // Admin credentials
        public const string ADMIN_USERNAME = "admin";
        public const string ADMIN_PASSWORD = "94730005";
        
        // Logging
        private static string logPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "ODSChat", "logs");
        
        [STAThread]
        static void Main()
        {
            // Ensure log directory exists
            Directory.CreateDirectory(logPath);
            
            // Log startup
            Log("Application starting...");
            
            // Set up global exception handler
            Application.ThreadException += (s, e) => {
                Log("Thread Exception: " + e.Exception.Message);
                MessageBox.Show("Wystąpił błąd: " + e.Exception.Message, "Błąd", 
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
            };
            
            Application.SetHighDpiMode(HighDpiMode.SystemAware);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            
            // Load configuration
            LoadConfig();
            
            Application.Run(new LoginForm());
            
            Log("Application closed.");
        }
        
        public static void LoadConfig()
        {
            try
            {
                var appSettings = System.Configuration.ConfigurationManager.AppSettings;
                
                if (appSettings["ServerUrl"] != null)
                    ServerUrl = appSettings["ServerUrl"];
                
                Log("Configuration loaded. Server: " + ServerUrl);
            }
            catch (Exception ex)
            {
                Log("Error loading config: " + ex.Message);
            }
        }
        
        public static void Log(string message)
        {
            try
            {
                string logFile = Path.Combine(logPath, "odschat-" + DateTime.Now.ToString("yyyy-MM-dd") + ".log");
                string logEntry = "[" + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "] " + message + Environment.NewLine;
                File.AppendAllText(logFile, logEntry);
            }
            catch
            {
                // Ignore logging errors
            }
        }
        
        // API Methods
        public static async System.Threading.Tasks.Task<Dictionary<string, object>> Login(string username, string password)
        {
            try
            {
                var content = new Dictionary<string, string>
                {
                    { "username", username },
                    { "password", password }
                };
                
                var json = JsonSerializer.Serialize(content);
                var httpContent = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
                
                var response = await httpClient.PostAsync(ServerUrl + "/api/auth/login", httpContent);
                var responseContent = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    var result = JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                    if (result.ContainsKey("token"))
                    {
                        CurrentToken = result["token"].ToString();
                        CurrentUsername = username;
                        httpClient.DefaultRequestHeaders.Authorization = 
                            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", CurrentToken);
                    }
                    return result;
                }
                else
                {
                    var error = JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                    throw new Exception(error.ContainsKey("message") ? error["message"].ToString() : "Login failed");
                }
            }
            catch (Exception ex)
            {
                Log("Login error: " + ex.Message);
                throw;
            }
        }
        
        public static async System.Threading.Tasks.Task<Dictionary<string, object>> Register(string username, string email, string password)
        {
            try
            {
                var content = new Dictionary<string, string>
                {
                    { "username", username },
                    { "email", email },
                    { "password", password }
                };
                
                var json = JsonSerializer.Serialize(content);
                var httpContent = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
                
                var response = await httpClient.PostAsync(ServerUrl + "/api/auth/register", httpContent);
                var responseContent = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    return JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                }
                else
                {
                    var error = JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                    throw new Exception(error.ContainsKey("message") ? error["message"].ToString() : "Registration failed");
                }
            }
            catch (Exception ex)
            {
                Log("Registration error: " + ex.Message);
                throw;
            }
        }
        
        public static async System.Threading.Tasks.Task<List<Dictionary<string, object>>> GetServers()
        {
            try
            {
                var response = await httpClient.GetAsync(ServerUrl + "/api/servers");
                var content = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    var result = JsonSerializer.Deserialize<Dictionary<string, object>>(content);
                    var serversJson = result["servers"].ToString();
                    return JsonSerializer.Deserialize<List<Dictionary<string, object>>>(serversJson);
                }
                return new List<Dictionary<string, object>>();
            }
            catch (Exception ex)
            {
                Log("GetServers error: " + ex.Message);
                return new List<Dictionary<string, object>>();
            }
        }
        
        public static async System.Threading.Tasks.Task<List<Dictionary<string, object>>> GetMessages(string serverId, string roomId, int limit = 50)
        {
            try
            {
                var response = await httpClient.GetAsync(
                    ServerUrl + $"/api/servers/{serverId}/rooms/{roomId}/messages?limit={limit}");
                var content = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    var result = JsonSerializer.Deserialize<Dictionary<string, object>>(content);
                    var messagesJson = result["messages"].ToString();
                    return JsonSerializer.Deserialize<List<Dictionary<string, object>>>(messagesJson);
                }
                return new List<Dictionary<string, object>>();
            }
            catch (Exception ex)
            {
                Log("GetMessages error: " + ex.Message);
                return new List<Dictionary<string, object>>();
            }
        }
        
        public static async System.Threading.Tasks.Task<Dictionary<string, object>> SendMessage(string serverId, string roomId, string text)
        {
            try
            {
                var content = new Dictionary<string, string>
                {
                    { "text", text }
                };
                
                var json = JsonSerializer.Serialize(content);
                var httpContent = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
                
                var response = await httpClient.PostAsync(
                    ServerUrl + $"/api/servers/{serverId}/rooms/{roomId}/messages", httpContent);
                var responseContent = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    return JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                }
                else
                {
                    var error = JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                    throw new Exception(error["message"].ToString());
                }
            }
            catch (Exception ex)
            {
                Log("SendMessage error: " + ex.Message);
                throw;
            }
        }
        
        public static async System.Threading.Tasks.Task<Dictionary<string, object>> CreateServer(string name, string description = "")
        {
            try
            {
                var content = new Dictionary<string, string>
                {
                    { "name", name },
                    { "description", description }
                };
                
                var json = JsonSerializer.Serialize(content);
                var httpContent = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
                
                var response = await httpClient.PostAsync(ServerUrl + "/api/servers", httpContent);
                var responseContent = await response.Content.ReadAsStringAsync();
                
                if (response.IsSuccessStatusCode)
                {
                    return JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                }
                else
                {
                    var error = JsonSerializer.Deserialize<Dictionary<string, object>>(responseContent);
                    throw new Exception(error["message"].ToString());
                }
            }
            catch (Exception ex)
            {
                Log("CreateServer error: " + ex.Message);
                throw;
            }
        }
        
        public static void Logout()
        {
            CurrentToken = null;
            CurrentUsername = null;
            httpClient.DefaultRequestHeaders.Authorization = null;
            Log("User logged out.");
        }
    }
}
