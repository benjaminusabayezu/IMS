// Theme Management
class ThemeManager {
    constructor() {
        this.theme = localStorage.getItem('theme') || 'dark';
        this.initTheme();
        this.initEventListeners();
    }

    initTheme() {
        this.applyTheme(this.theme);
        this.updateThemeIcon();
    }

    initEventListeners() {
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }

        // Listen for system theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem('theme')) {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme(this.theme);
        this.saveTheme();
        this.updateThemeIcon();
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        
        // Update CSS variables
        if (theme === 'light') {
            this.updateCSSVariables('light');
        } else {
            this.updateCSSVariables('dark');
        }

        // Save to server session
        this.saveThemeToServer(theme);
    }

    updateCSSVariables(theme) {
        const root = document.documentElement;
        
        if (theme === 'light') {
            root.style.setProperty('--primary-dark', '#f8f9fa');
            root.style.setProperty('--secondary-dark', '#e9ecef');
            root.style.setProperty('--text-light', '#212529');
            root.style.setProperty('--text-dim', '#6c757d');
            root.style.setProperty('--card-bg', '#ffffff');
            root.style.setProperty('--border-color', '#dee2e6');
            root.style.setProperty('--accent-blue', '#0d6efd');
            root.style.setProperty('--accent-gold', '#fd7e14');
            root.style.setProperty('--accent-purple', '#6f42c1');
        } else {
            root.style.setProperty('--primary-dark', '#0a192f');
            root.style.setProperty('--secondary-dark', '#112240');
            root.style.setProperty('--text-light', '#e6f1ff');
            root.style.setProperty('--text-dim', '#8892b0');
            root.style.setProperty('--card-bg', '#112240');
            root.style.setProperty('--border-color', '#233554');
            root.style.setProperty('--accent-blue', '#64ffda');
            root.style.setProperty('--accent-gold', '#f9c74f');
            root.style.setProperty('--accent-purple', '#9d4edd');
        }
    }

    updateThemeIcon() {
        const themeIcon = document.querySelector('#theme-toggle i');
        if (themeIcon) {
            themeIcon.className = this.theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }

    saveTheme() {
        localStorage.setItem('theme', this.theme);
    }

    async saveThemeToServer(theme) {
        try {
            await fetch('/set_theme', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ theme })
            });
        } catch (error) {
            console.error('Failed to save theme to server:', error);
        }
    }
}

// Initialize theme manager
document.addEventListener('DOMContentLoaded', () => {
    window.themeManager = new ThemeManager();
});