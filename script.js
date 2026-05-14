/* ============================================
   CalcPro — Calculator Logic
   ============================================ */

class Calculator {
    constructor() {
        // State
        this.currentInput = '0';
        this.previousInput = '';
        this.operator = null;
        this.shouldResetDisplay = false;
        this.expression = '';
        this.history = [];
        this.mode = 'basic'; // basic | scientific
        this.historyOpen = false;
        this.waitingForSciInput = false;
        this.sciFunction = null;
        this.parenCount = 0;
        this.fullExpression = '';

        // DOM Elements
        this.resultEl = document.getElementById('result');
        this.expressionEl = document.getElementById('expression');
        this.displayEl = document.getElementById('display');
        this.sciPad = document.getElementById('sciPad');
        this.modeIndicator = document.getElementById('modeIndicator');
        this.historyOverlay = document.getElementById('historyOverlay');
        this.historyList = document.getElementById('historyList');

        this.init();
    }

    init() {
        // Button clicks
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleButton(e.target.dataset.action);
                this.addRipple(e.target);
            });
        });

        // Mode toggle
        document.getElementById('basicModeBtn').addEventListener('click', () => this.setMode('basic'));
        document.getElementById('sciModeBtn').addEventListener('click', () => this.setMode('scientific'));

        // History
        document.getElementById('historyToggle').addEventListener('click', () => this.toggleHistory());
        document.getElementById('clearHistoryBtn').addEventListener('click', () => this.clearHistory());

        // Close history on outside click
        this.historyOverlay.addEventListener('click', (e) => {
            if (e.target === this.historyOverlay) this.toggleHistory();
        });

        // Keyboard
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Load history from localStorage
        this.loadHistory();
    }

    // --- Button Handler ---
    handleButton(action) {
        if (!action) return;

        // Numbers
        if (/^[0-9]$/.test(action)) {
            this.inputNumber(action);
            return;
        }

        switch (action) {
            case 'decimal': this.inputDecimal(); break;
            case 'add': this.setOperator('+'); break;
            case 'subtract': this.setOperator('−'); break;
            case 'multiply': this.setOperator('×'); break;
            case 'divide': this.setOperator('÷'); break;
            case 'equals': this.calculate(); break;
            case 'clear': this.clear(); break;
            case 'backspace': this.backspace(); break;
            case 'percent': this.percent(); break;
            case 'toggleSign': this.toggleSign(); break;
            // Scientific
            case 'sin': this.sciCalc('sin'); break;
            case 'cos': this.sciCalc('cos'); break;
            case 'tan': this.sciCalc('tan'); break;
            case 'log': this.sciCalc('log'); break;
            case 'ln': this.sciCalc('ln'); break;
            case 'sqrt': this.sciCalc('sqrt'); break;
            case 'square': this.sciCalc('square'); break;
            case 'power': this.setOperator('^'); break;
            case 'pi': this.inputConstant(Math.PI, 'π'); break;
            case 'e': this.inputConstant(Math.E, 'e'); break;
            case 'factorial': this.sciCalc('factorial'); break;
            case 'abs': this.sciCalc('abs'); break;
            case 'openParen': this.inputParen('('); break;
            case 'closeParen': this.inputParen(')'); break;
        }
    }

    // --- Number Input ---
    inputNumber(num) {
        if (this.shouldResetDisplay) {
            this.currentInput = num;
            this.shouldResetDisplay = false;
        } else {
            if (this.currentInput === '0' && num !== '0') {
                this.currentInput = num;
            } else if (this.currentInput === '0' && num === '0') {
                return;
            } else {
                if (this.currentInput.replace(/[^0-9]/g, '').length >= 15) return;
                this.currentInput += num;
            }
        }
        this.updateDisplay();
    }

    // --- Decimal ---
    inputDecimal() {
        if (this.shouldResetDisplay) {
            this.currentInput = '0.';
            this.shouldResetDisplay = false;
        } else if (!this.currentInput.includes('.')) {
            this.currentInput += '.';
        }
        this.updateDisplay();
    }

    // --- Operator ---
    setOperator(op) {
        if (this.operator && !this.shouldResetDisplay) {
            this.calculate(true);
        }

        this.previousInput = this.currentInput;
        this.operator = op;
        this.shouldResetDisplay = true;

        this.expression = `${this.formatNumber(this.previousInput)} ${op}`;
        this.updateExpression();
        this.highlightOperator(op);
    }

    // --- Calculate ---
    calculate(isChained = false) {
        if (!this.operator || !this.previousInput) {
            if (!isChained) {
                // If user presses = without operator, just animate
                this.animateResult();
            }
            return;
        }

        const prev = parseFloat(this.previousInput);
        const curr = parseFloat(this.currentInput);
        let result;

        switch (this.operator) {
            case '+': result = prev + curr; break;
            case '−': result = prev - curr; break;
            case '×': result = prev * curr; break;
            case '÷':
                if (curr === 0) {
                    this.showError("Nolga bo'lish mumkin emas");
                    return;
                }
                result = prev / curr;
                break;
            case '^': result = Math.pow(prev, curr); break;
            default: return;
        }

        const expr = `${this.formatNumber(this.previousInput)} ${this.operator} ${this.formatNumber(this.currentInput)}`;

        if (!isFinite(result)) {
            this.showError("Xatolik");
            return;
        }

        result = this.roundResult(result);
        
        if (!isChained) {
            this.addToHistory(expr, result);
            this.expression = expr + ' =';
            this.updateExpression();
        }

        this.currentInput = result.toString();
        this.operator = null;
        this.previousInput = '';
        this.shouldResetDisplay = true;
        this.clearOperatorHighlight();

        this.updateDisplay();
        this.animateResult();
    }

    // --- Scientific Calculations ---
    sciCalc(func) {
        const val = parseFloat(this.currentInput);
        let result;
        let exprStr = '';

        switch (func) {
            case 'sin':
                result = Math.sin(val * Math.PI / 180);
                exprStr = `sin(${this.formatNumber(val)}°)`;
                break;
            case 'cos':
                result = Math.cos(val * Math.PI / 180);
                exprStr = `cos(${this.formatNumber(val)}°)`;
                break;
            case 'tan':
                if (val % 180 === 90) {
                    this.showError("Aniqlanmagan");
                    return;
                }
                result = Math.tan(val * Math.PI / 180);
                exprStr = `tan(${this.formatNumber(val)}°)`;
                break;
            case 'log':
                if (val <= 0) { this.showError("Musbat son kerak"); return; }
                result = Math.log10(val);
                exprStr = `log(${this.formatNumber(val)})`;
                break;
            case 'ln':
                if (val <= 0) { this.showError("Musbat son kerak"); return; }
                result = Math.log(val);
                exprStr = `ln(${this.formatNumber(val)})`;
                break;
            case 'sqrt':
                if (val < 0) { this.showError("Manfiy sondan ildiz olinmaydi"); return; }
                result = Math.sqrt(val);
                exprStr = `√(${this.formatNumber(val)})`;
                break;
            case 'square':
                result = val * val;
                exprStr = `(${this.formatNumber(val)})²`;
                break;
            case 'factorial':
                if (val < 0 || !Number.isInteger(val)) {
                    this.showError("Natural son kerak");
                    return;
                }
                if (val > 170) {
                    this.showError("Son juda katta");
                    return;
                }
                result = this.factorial(val);
                exprStr = `${this.formatNumber(val)}!`;
                break;
            case 'abs':
                result = Math.abs(val);
                exprStr = `|${this.formatNumber(val)}|`;
                break;
        }

        if (result === undefined || !isFinite(result)) {
            this.showError("Xatolik");
            return;
        }

        result = this.roundResult(result);
        this.addToHistory(exprStr, result);
        this.expression = exprStr + ' =';
        this.updateExpression();
        this.currentInput = result.toString();
        this.shouldResetDisplay = true;
        this.updateDisplay();
        this.animateResult();
    }

    factorial(n) {
        if (n === 0 || n === 1) return 1;
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        return result;
    }

    // --- Constants ---
    inputConstant(value, symbol) {
        this.currentInput = value.toString();
        this.shouldResetDisplay = true;
        this.updateDisplay();
    }

    // --- Parentheses ---
    inputParen(p) {
        // Simplified paren support: just insert to expression
        if (p === '(') {
            this.parenCount++;
        } else {
            if (this.parenCount <= 0) return;
            this.parenCount--;
        }
    }

    // --- Utility Functions ---
    clear() {
        this.currentInput = '0';
        this.previousInput = '';
        this.operator = null;
        this.shouldResetDisplay = false;
        this.expression = '';
        this.clearOperatorHighlight();
        this.updateDisplay();
        this.updateExpression();
    }

    backspace() {
        if (this.shouldResetDisplay) return;
        if (this.currentInput.length === 1 || (this.currentInput.length === 2 && this.currentInput.startsWith('-'))) {
            this.currentInput = '0';
        } else {
            this.currentInput = this.currentInput.slice(0, -1);
        }
        this.updateDisplay();
    }

    percent() {
        const val = parseFloat(this.currentInput);
        if (this.previousInput && this.operator) {
            // Calculate percentage of previous input
            const prev = parseFloat(this.previousInput);
            this.currentInput = this.roundResult(prev * val / 100).toString();
        } else {
            this.currentInput = this.roundResult(val / 100).toString();
        }
        this.updateDisplay();
    }

    toggleSign() {
        if (this.currentInput === '0') return;
        if (this.currentInput.startsWith('-')) {
            this.currentInput = this.currentInput.slice(1);
        } else {
            this.currentInput = '-' + this.currentInput;
        }
        this.updateDisplay();
    }

    // --- Display ---
    updateDisplay() {
        const displayText = this.formatDisplayNumber(this.currentInput);
        this.resultEl.textContent = displayText;

        // Auto-shrink for long numbers
        if (displayText.length > 12) {
            this.resultEl.classList.add('shrink');
        } else {
            this.resultEl.classList.remove('shrink');
        }

        this.resultEl.classList.remove('error');
    }

    updateExpression() {
        this.expressionEl.textContent = this.expression;
    }

    formatDisplayNumber(numStr) {
        if (numStr === '' || numStr === '-') return numStr || '0';
        
        // If it ends with a decimal, keep it
        if (numStr.endsWith('.')) {
            const parts = numStr.split('.');
            return this.addCommas(parts[0]) + '.';
        }

        const num = parseFloat(numStr);
        if (isNaN(num)) return numStr;

        // Scientific notation for very large/small numbers
        if (Math.abs(num) >= 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
            return num.toExponential(6);
        }

        const parts = numStr.split('.');
        let formatted = this.addCommas(parts[0]);
        if (parts.length > 1) {
            formatted += '.' + parts[1];
        }
        return formatted;
    }

    addCommas(intStr) {
        const isNeg = intStr.startsWith('-');
        let digits = isNeg ? intStr.slice(1) : intStr;
        let result = '';
        let count = 0;
        for (let i = digits.length - 1; i >= 0; i--) {
            result = digits[i] + result;
            count++;
            if (count % 3 === 0 && i !== 0) {
                result = ',' + result;
            }
        }
        return isNeg ? '-' + result : result;
    }

    formatNumber(val) {
        const num = parseFloat(val);
        if (isNaN(num)) return val;
        if (Number.isInteger(num) && Math.abs(num) < 1e15) {
            return num.toLocaleString('en-US');
        }
        return num.toString();
    }

    roundResult(num) {
        // Avoid floating point issues
        return parseFloat(num.toPrecision(12));
    }

    animateResult() {
        this.resultEl.classList.remove('animate');
        void this.resultEl.offsetWidth; // Force reflow
        this.resultEl.classList.add('animate');
    }

    showError(msg) {
        this.expression = '';
        this.updateExpression();
        this.resultEl.textContent = msg;
        this.resultEl.classList.add('error');
        this.displayEl.classList.add('shake');
        setTimeout(() => this.displayEl.classList.remove('shake'), 400);
        this.currentInput = '0';
        this.previousInput = '';
        this.operator = null;
        this.shouldResetDisplay = true;
        this.clearOperatorHighlight();
    }

    addRipple(btn) {
        btn.classList.remove('ripple');
        void btn.offsetWidth;
        btn.classList.add('ripple');
        setTimeout(() => btn.classList.remove('ripple'), 400);
    }

    // --- Operator Highlighting ---
    highlightOperator(op) {
        this.clearOperatorHighlight();
        const opMap = { '+': 'add', '−': 'subtract', '×': 'multiply', '÷': 'divide', '^': 'power' };
        const actionName = opMap[op];
        if (actionName) {
            const btn = document.querySelector(`[data-action="${actionName}"]`);
            if (btn) btn.classList.add('active-op');
        }
    }

    clearOperatorHighlight() {
        document.querySelectorAll('.active-op').forEach(b => b.classList.remove('active-op'));
    }

    // --- Mode ---
    setMode(mode) {
        this.mode = mode;
        
        document.getElementById('basicModeBtn').classList.toggle('active', mode === 'basic');
        document.getElementById('sciModeBtn').classList.toggle('active', mode === 'scientific');

        if (mode === 'scientific') {
            this.modeIndicator.classList.add('right');
            this.sciPad.classList.remove('hidden');
        } else {
            this.modeIndicator.classList.remove('right');
            this.sciPad.classList.add('hidden');
        }
    }

    // --- History ---
    toggleHistory() {
        this.historyOpen = !this.historyOpen;
        this.historyOverlay.classList.toggle('hidden', !this.historyOpen);
        document.getElementById('historyToggle').classList.toggle('active', this.historyOpen);
    }

    addToHistory(expr, result) {
        this.history.unshift({ expr, result: result.toString() });
        if (this.history.length > 50) this.history.pop();
        this.saveHistory();
        this.renderHistory();
    }

    clearHistory() {
        this.history = [];
        this.saveHistory();
        this.renderHistory();
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<div class="history-empty">Hali hisob-kitob qilinmagan</div>';
            return;
        }

        this.historyList.innerHTML = this.history.map((item, i) => `
            <div class="history-item" data-index="${i}">
                <div class="history-expr">${item.expr}</div>
                <div class="history-result">= ${this.formatDisplayNumber(item.result)}</div>
            </div>
        `).join('');

        // Click to use result
        this.historyList.querySelectorAll('.history-item').forEach(el => {
            el.addEventListener('click', () => {
                const idx = parseInt(el.dataset.index);
                this.currentInput = this.history[idx].result;
                this.shouldResetDisplay = true;
                this.updateDisplay();
                this.toggleHistory();
            });
        });
    }

    saveHistory() {
        try {
            localStorage.setItem('calcpro_history', JSON.stringify(this.history));
        } catch (e) {}
    }

    loadHistory() {
        try {
            const saved = localStorage.getItem('calcpro_history');
            if (saved) {
                this.history = JSON.parse(saved);
                this.renderHistory();
            }
        } catch (e) {}
    }

    // --- Keyboard ---
    handleKeyboard(e) {
        // Prevent default for calculator keys
        const key = e.key;

        if (/^[0-9]$/.test(key)) {
            e.preventDefault();
            this.handleButton(key);
            this.flashButton(`[data-action="${key}"]`);
        } else {
            const keyMap = {
                '.': 'decimal',
                ',': 'decimal',
                '+': 'add',
                '-': 'subtract',
                '*': 'multiply',
                '/': 'divide',
                '%': 'percent',
                'Enter': 'equals',
                '=': 'equals',
                'Backspace': 'backspace',
                'Delete': 'clear',
                'Escape': 'clear',
            };

            if (keyMap[key]) {
                e.preventDefault();
                this.handleButton(keyMap[key]);
                this.flashButton(`[data-action="${keyMap[key]}"]`);
            }
        }
    }

    flashButton(selector) {
        const btn = document.querySelector(selector);
        if (btn) {
            btn.classList.add('ripple');
            setTimeout(() => btn.classList.remove('ripple'), 300);
        }
    }
}

// --- Initialize ---
document.addEventListener('DOMContentLoaded', () => {
    new Calculator();
});
