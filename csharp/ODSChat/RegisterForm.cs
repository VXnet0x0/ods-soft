using System;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;

namespace ODSChat
{
    public class RegisterForm : Form
    {
        private TextBox txtUsername;
        private TextBox txtEmail;
        private TextBox txtPassword;
        private TextBox txtConfirmPassword;
        private Button btnRegister;
        private Button btnCancel;
        
        public RegisterForm()
        {
            InitializeComponent();
        }
        
        private void InitializeComponent()
        {
            this.Text = "ODS Chat - Rejestracja";
            this.Size = new Size(450, 500);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.BackColor = Color.FromArgb(30, 30, 46);
            
            // Title
            var lblTitle = new Label
            {
                Text = "Utwórz konto",
                Font = new Font("Segoe UI", 24, FontStyle.Bold),
                ForeColor = Color.FromArgb(137, 180, 250),
                Location = new Point(50, 20),
                Size = new Size(350, 40),
                TextAlign = ContentAlignment.MiddleCenter
            };
            
            var lblSubtitle = new Label
            {
                Text = "Dołącz do ODS Chat już dziś!",
                Font = new Font("Segoe UI", 10),
                ForeColor = Color.FromArgb(166, 173, 200),
                Location = new Point(50, 60),
                Size = new Size(350, 20),
                TextAlign = ContentAlignment.MiddleCenter
            };
            
            // Username
            var lblUsername = new Label
            {
                Text = "Nazwa użytkownika:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 100),
                Size = new Size(200, 20)
            };
            
            txtUsername = new TextBox
            {
                Location = new Point(50, 125),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle
            };
            
            // Email
            var lblEmail = new Label
            {
                Text = "Adres email:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 170),
                Size = new Size(200, 20)
            };
            
            txtEmail = new TextBox
            {
                Location = new Point(50, 195),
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
                Location = new Point(50, 240),
                Size = new Size(200, 20)
            };
            
            txtPassword = new TextBox
            {
                Location = new Point(50, 265),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle,
                UseSystemPasswordChar = true
            };
            
            // Confirm Password
            var lblConfirmPassword = new Label
            {
                Text = "Potwierdź hasło:",
                ForeColor = Color.FromArgb(205, 214, 244),
                Location = new Point(50, 310),
                Size = new Size(200, 20)
            };
            
            txtConfirmPassword = new TextBox
            {
                Location = new Point(50, 335),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(40, 40, 64),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle,
                UseSystemPasswordChar = true
            };
            
            // Register Button
            btnRegister = new Button
            {
                Text = "Zarejestruj się",
                Location = new Point(50, 385),
                Size = new Size(350, 40),
                Font = new Font("Segoe UI", 12, FontStyle.Bold),
                BackColor = Color.FromArgb(88, 101, 242),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            btnRegister.FlatAppearance.BorderSize = 0;
            btnRegister.Click += BtnRegister_Click;
            
            // Cancel Button
            btnCancel = new Button
            {
                Text = "Anuluj",
                Location = new Point(50, 430),
                Size = new Size(350, 30),
                Font = new Font("Segoe UI", 11),
                BackColor = Color.FromArgb(46, 51, 73),
                ForeColor = Color.FromArgb(205, 214, 244),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            btnCancel.FlatAppearance.BorderSize = 0;
            btnCancel.Click += (s, e) => this.Close();
            
            // Add controls
            this.Controls.Add(lblTitle);
            this.Controls.Add(lblSubtitle);
            this.Controls.Add(lblUsername);
            this.Controls.Add(txtUsername);
            this.Controls.Add(lblEmail);
            this.Controls.Add(txtEmail);
            this.Controls.Add(lblPassword);
            this.Controls.Add(txtPassword);
            this.Controls.Add(lblConfirmPassword);
            this.Controls.Add(txtConfirmPassword);
            this.Controls.Add(btnRegister);
            this.Controls.Add(btnCancel);
        }
        
        private async void BtnRegister_Click(object sender, EventArgs e)
        {
            // Validation
            if (string.IsNullOrWhiteSpace(txtUsername.Text) || 
                string.IsNullOrWhiteSpace(txtEmail.Text) ||
                string.IsNullOrWhiteSpace(txtPassword.Text) ||
                string.IsNullOrWhiteSpace(txtConfirmPassword.Text))
            {
                MessageBox.Show("Wypełnij wszystkie pola!", "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            if (txtUsername.Text.Length < 3)
            {
                MessageBox.Show("Nazwa użytkownika musi mieć minimum 3 znaki!", "Błąd", 
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            if (txtPassword.Text.Length < 6)
            {
                MessageBox.Show("Hasło musi mieć minimum 6 znaków!", "Błąd", 
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            if (txtPassword.Text != txtConfirmPassword.Text)
            {
                MessageBox.Show("Hasła nie są identyczne!", "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            
            btnRegister.Enabled = false;
            btnRegister.Text = "Rejestracja...";
            
            try
            {
                await Program.Register(txtUsername.Text.Trim(), txtEmail.Text.Trim(), txtPassword.Text);
                
                MessageBox.Show("Konto utworzone pomyślnie! Możesz się teraz zalogować.", "Sukces", 
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                
                this.Close();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Błąd rejestracji: " + ex.Message, "Błąd", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Program.Log("Registration failed: " + ex.Message);
            }
            finally
            {
                btnRegister.Enabled = true;
                btnRegister.Text = "Zarejestruj się";
            }
        }
    }
}
