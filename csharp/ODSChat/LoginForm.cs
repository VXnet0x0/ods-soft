using System;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;

namespace ODSChat
{
    public class LoginForm : Form
    {
        private TextBox txtUsername;
        private TextBox txtPassword;
        private TextBox txtApiUrl;
        private Button btnLogin;
        private Button btnRegister;
        private Button btnGuest;
        private Label lblTitle;
        private Label lblSubtitle;
        private Panel panelMain;
        private CheckBox chkRememberMe;
        
        public LoginForm()
        {
            InitializeComponent();
            LoadSettings();
        }
        
        private void InitializeComponent()
        {
            this.Text = "ODS Chat - Logowanie";
            this.Size = new Size(450, 550);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(30, 30, 46);
            
            // Main Panel
            panelMain = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.Transparent
            };
            
            // Title
            lblTitle = new Label
            {
                Text = "ODS Chat",
                Font = new Font("Segoe UI", 32, FontStyle.Bold),
                ForeColor = Color.FromArgb(137, 180, 250),
                Location = new Point(50, 40),
                Size = new Size(350, 50),
                TextAlign = ContentAlignment.MiddleCenter
            };
            
            // Subtitle
            lblSubtitle = new Label
            {
                Text = "Stworzone przez Karol Kopec\n6 es sp11 Bialystok",
                Font = new Font("Segoe UI", 10),
                ForeColor = Color.FromArgb(166, 173, 200),
                Location = new Point(50, 90),
                Size = new Size(350, 40),
                TextAlign = ContentAlignment.MiddleCenter
            };
            
            // Username
            var lblUsername = new Label
            {
                Text = "Nazwa użytkownika:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 150),
                Size = new Size(200, 20)
            };
            
            txtUsername = new TextBox
            {
                Location = new Point(50, 175),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle
            };
            
            // Password
            var lblPassword = new Label
            {
                Text = "Hasło:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 220),
                Size = new Size(200, 20)
            };
            
            txtPassword = new TextBox
            {
                Location = new Point(50, 245),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle,
                UseSystemPasswordChar = true
            };
            
            // API URL
            var lblApiUrl = new Label
            {
                Text = "Adres serwera API:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 290),
                Size = new Size(200, 20)
            };
            
            txtApiUrl = new TextBox
            {
                Location = new Point(50, 315),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 11),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle,
                Text = "http://localhost:3000"
            };
            
            // Remember Me
            chkRememberMe = new CheckBox
            {
                Text = "Zapamiętaj mnie",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 355),
                Size = new Size(150, 20),
                Checked = false
            };
            
            // Login Button
            btnLogin = new Button
            {
                Text = "Zaloguj się",
                Location = new Point(50, 390),
                Size = new Size(350, 40),
                Font = new Font("Segoe UI", 12, FontStyle.Bold),
                BackColor = Color.FromArgb(88, 101, 242),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            btnLogin.FlatAppearance.BorderSize = 0;
            btnLogin.Click += BtnLogin_Click;
            
            // Register Button
            btnRegister = new Button
            {
                Text = "Zarejestruj się",
                Location = new Point(50, 440),
                Size = new Size(350, 35),
                Font = new Font("Segoe UI", 11),
                BackColor = Color.FromArgb(46, 51, 73),
                ForeColor = Color.FromArgb(205, 214, 244),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            btnRegister.FlatAppearance.BorderSize = 0;
            btnRegister.Click += BtnRegister_Click;
            
            // Add controls
            panelMain.Controls.Add(lblTitle);
            panelMain.Controls.Add(lblSubtitle);
            panelMain.Controls.Add(lblUsername);
            panelMain.Controls.Add(txtUsername);
            panelMain.Controls.Add(lblPassword);
            panelMain.Controls.Add(txtPassword);
            panelMain.Controls.Add(lblApiUrl);
            panelMain.Controls.Add(txtApiUrl);
            panelMain.Controls.Add(chkRememberMe);
            panelMain.Controls.Add(btnLogin);
            panelMain.Controls.Add(btnRegister);
            
            this.Controls.Add(panelMain);
        }
        
        private void LoadSettings()
        {
            try
            {
                var settings = ODSChat.Properties.Settings.Default;
                
                if (!string.IsNullOrEmpty(settings.Username))
                {
                    txtUsername.Text = settings.Username;
                    chkRememberMe.Checked = true;
                }
                
                if (!string.IsNullOrEmpty(settings.LastServer))
                {
                    // Could be used for auto-connect
                }
            }
            catch (Exception ex)
            {
                Program.Log("LoadSettings error: " + ex.Message);
            }
        }
        
        private void SaveSettings()
        {
            try
            {
                var settings = ODSChat.Properties.Settings.Default;
                
                if (chkRememberMe.Checked)
                {
                    settings.Username = txtUsername.Text;
                }
                else
                {
                    settings.Username = "";
                }
                
                settings.Save();
            }
            catch (Exception ex)
            {
                Program.Log("SaveSettings error: " + ex.Message);
            }
        }
        
        private async void BtnLogin_Click(object sender, EventArgs e)
        {
            if (string.IsNullOrWhiteSpace(txtUsername.Text))
            {
                MessageBox.Show("Wprowadź nazwę użytkownika!", "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            if (string.IsNullOrWhiteSpace(txtPassword.Text))
            {
                MessageBox.Show("Wprowadź hasło!", "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            btnLogin.Enabled = false;
            btnLogin.Text = "Logowanie...";
            
            try
            {
                // Update server URL if changed
                if (!string.IsNullOrWhiteSpace(txtApiUrl.Text))
                {
                    Program.ServerUrl = txtApiUrl.Text.Trim();
                }
                
                var result = await Program.Login(txtUsername.Text.Trim(), txtPassword.Text);
                
                Program.Log("User logged in: " + txtUsername.Text);
                
                SaveSettings();
                
                this.Hide();
                var mainForm = new MainForm();
                mainForm.ShowDialog();
                this.Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Błąd logowania: " + ex.Message, "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Program.Log("Login failed: " + ex.Message);
            }
            finally
            {
                btnLogin.Enabled = true;
                btnLogin.Text = "Zaloguj się";
            }
        }
        
        private void BtnRegister_Click(object sender, EventArgs e)
        {
            var registerForm = new RegisterForm();
            registerForm.ShowDialog();
        }
    }
}
