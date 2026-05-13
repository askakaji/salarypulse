import tailwindAnimate from 'tailwindcss-animate';
import containerQuery from '@tailwindcss/container-queries';

export default {
    darkMode: ['class'],
    content: [
        './index.html',
        './pages/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './app/**/*.{ts,tsx}',
        './src/**/*.{ts,tsx}',
        './node_modules/streamdown/dist/**/*.js'
    ],
    safelist: ['border', 'border-border'],
    prefix: '',
    theme: {
        container: {
            center: true,
            padding: '2rem',
            screens: {
                '2xl': '1400px'
            }
        },
        extend: {
            colors: {
                border: 'hsl(var(--border))',
                input: 'hsl(var(--input))',
                ring: 'hsl(var(--ring))',
                background: 'hsl(var(--background))',
                foreground: 'hsl(var(--foreground))',
                primary: {
                    DEFAULT: 'hsl(var(--primary))',
                    foreground: 'hsl(var(--primary-foreground))'
                },
                secondary: {
                    DEFAULT: 'hsl(var(--secondary))',
                    foreground: 'hsl(var(--secondary-foreground))'
                },
                destructive: {
                    DEFAULT: 'hsl(var(--destructive))',
                    foreground: 'hsl(var(--destructive-foreground))'
                },
                muted: {
                    DEFAULT: 'hsl(var(--muted))',
                    foreground: 'hsl(var(--muted-foreground))'
                },
                accent: {
                    DEFAULT: 'hsl(var(--accent))',
                    foreground: 'hsl(var(--accent-foreground))'
                },
                popover: {
                    DEFAULT: 'hsl(var(--popover))',
                    foreground: 'hsl(var(--popover-foreground))'
                },
                card: {
                    DEFAULT: 'hsl(var(--card))',
                    foreground: 'hsl(var(--card-foreground))'
                },
                'money-green': {
                    DEFAULT: 'hsl(var(--money-green))',
                    light: 'hsl(var(--money-green-light))',
                    dark: 'hsl(var(--money-green-dark))'
                },
                gold: {
                    DEFAULT: 'hsl(var(--gold))',
                    light: 'hsl(var(--gold-light))',
                    dark: 'hsl(var(--gold-dark))'
                },
                sidebar: {
                    DEFAULT: 'hsl(var(--sidebar-background))',
                    foreground: 'hsl(var(--sidebar-foreground))',
                    primary: 'hsl(var(--sidebar-primary))',
                    'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
                    accent: 'hsl(var(--sidebar-accent))',
                    'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
                    border: 'hsl(var(--sidebar-border))',
                    ring: 'hsl(var(--sidebar-ring))'
                }
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)'
            },
            keyframes: {
                'accordion-down': {
                    from: {
                        height: '0'
                    },
                    to: {
                        height: 'var(--radix-accordion-content-height)'
                    }
                },
                'accordion-up': {
                    from: {
                        height: 'var(--radix-accordion-content-height)'
                    },
                    to: {
                        height: '0'
                    }
                },
                'money-pulse': {
                    '0%': { 
                        transform: 'scale(1)',
                        opacity: '1'
                    },
                    '50%': { 
                        transform: 'scale(1.05)',
                        opacity: '0.8'
                    },
                    '100%': { 
                        transform: 'scale(1)',
                        opacity: '1'
                    }
                },
                'count-up': {
                    '0%': { 
                        transform: 'translateY(20px)',
                        opacity: '0'
                    },
                    '100%': { 
                        transform: 'translateY(0)',
                        opacity: '1'
                    }
                },
                'shine': {
                    '0%': { 
                        backgroundPosition: '-100% 0'
                    },
                    '100%': { 
                        backgroundPosition: '100% 0'
                    }
                }
            },
            animation: {
                'accordion-down': 'accordion-down 0.2s ease-out',
                'accordion-up': 'accordion-up 0.2s ease-out',
                'money-pulse': 'money-pulse 2s ease-in-out infinite',
                'count-up': 'count-up 0.6s ease-out',
                'shine': 'shine 2s ease-in-out infinite'
            },
            backgroundImage: {
                'gradient-money': 'var(--gradient-money)',
                'gradient-success': 'var(--gradient-success)',
                'gradient-card': 'var(--gradient-card)'
            },
            fontFamily: {
                'poster': ['JiYingHuiPianWenSong', 'Georgia', 'serif'],
                'mono': ['Roboto Mono', 'SF Mono', 'Fira Code', 'Consolas', 'monospace'],
            },
            boxShadow: {
                'money': 'var(--shadow-money)',
                'gold': 'var(--shadow-gold)',
                'elevated': 'var(--shadow-elevated)'
            }
        }
    },
    plugins: [
        tailwindAnimate,
        containerQuery,
        function ({addUtilities}) {
            addUtilities(
                {
                    '.border-t-solid': {'border-top-style': 'solid'},
                    '.border-r-solid': {'border-right-style': 'solid'},
                    '.border-b-solid': {'border-bottom-style': 'solid'},
                    '.border-l-solid': {'border-left-style': 'solid'},
                    '.border-t-dashed': {'border-top-style': 'dashed'},
                    '.border-r-dashed': {'border-right-style': 'dashed'},
                    '.border-b-dashed': {'border-bottom-style': 'dashed'},
                    '.border-l-dashed': {'border-left-style': 'dashed'},
                    '.border-t-dotted': {'border-top-style': 'dotted'},
                    '.border-r-dotted': {'border-right-style': 'dotted'},
                    '.border-b-dotted': {'border-bottom-style': 'dotted'},
                    '.border-l-dotted': {'border-left-style': 'dotted'},
                },
                ['responsive']
            );
        },
    ],
};
