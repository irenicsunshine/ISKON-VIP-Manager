// ISKCON VIP Entry Management System - Local Storage Implementation

class VIPManager {
    constructor() {
        this.maxCapacity = 50;
        this.currentDevotees = this.loadFromStorage('devotees') || this.getInitialData();
        this.entryHistory = this.loadFromStorage('entryHistory') || [];
        this.todayStats = this.loadFromStorage('todayStats') || { entries: 6, exits: 4 };
        this.currentScannedDevotee = null;
        
        this.initializeApp();
        this.updateDateTime();
        this.updateDashboard();
        this.startTimers();
        
        // Update time every second
        setInterval(() => this.updateDateTime(), 1000);
        // Update temporary exit timers every minute
        setInterval(() => this.updateTempExitTimers(), 60000);
    }

    getInitialData() {
        return [
            {
                name: "Radhika Devi",
                passId: "VIP-2024-001",
                remainingEntries: 3,
                status: "checked_in",
                entryTime: "10:30 AM",
                type: "vip"
            },
            {
                name: "Krishna Das",
                passId: "VIP-2024-002",
                remainingEntries: 2,
                status: "temp_exit",
                exitTime: "11:15 AM",
                tempExitStart: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
                type: "vip"
            },
            {
                name: "Govinda Prabhu",
                passId: "VIP-2024-003",
                remainingEntries: 4,
                status: "outside",
                type: "vip"
            },
            {
                name: "Gauranga Devi",
                passId: "VIP-2024-004",
                remainingEntries: 1,
                status: "checked_in",
                entryTime: "09:45 AM",
                type: "vip"
            }
        ];
    }

    initializeApp() {
        // Initialize event listeners
        document.getElementById('scanBtn').addEventListener('click', () => this.startScan());
        document.getElementById('cancelScanBtn').addEventListener('click', () => this.closeScanModal());
        document.getElementById('modalBackdrop').addEventListener('click', () => this.closeScanModal());
        document.getElementById('alertBackdrop').addEventListener('click', () => this.closeAlertModal());
        document.getElementById('alertOkBtn').addEventListener('click', () => this.closeAlertModal());
        document.getElementById('backupBtn').addEventListener('click', () => this.backupData());

        // Action button listeners
        document.getElementById('checkInBtn').addEventListener('click', () => this.performAction('check_in'));
        document.getElementById('tempExitBtn').addEventListener('click', () => this.performAction('temp_exit'));
        document.getElementById('finalExitBtn').addEventListener('click', () => this.performAction('final_exit'));
        document.getElementById('reentryBtn').addEventListener('click', () => this.performAction('reentry'));
    }

    updateDateTime() {
        const now = new Date();
        const timeOptions = { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit',
            hour12: true 
        };
        const dateOptions = { 
            weekday: 'long',
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };

        document.getElementById('currentTime').textContent = now.toLocaleTimeString('en-IN', timeOptions);
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-IN', dateOptions);
    }

    updateDashboard() {
        const checkedInCount = this.currentDevotees.filter(d => d.status === 'checked_in').length;
        const tempExitCount = this.currentDevotees.filter(d => d.status === 'temp_exit').length;
        const occupancyPercent = Math.round((checkedInCount / this.maxCapacity) * 100);

        // Update occupancy display
        document.getElementById('currentCount').textContent = checkedInCount;
        document.getElementById('maxCapacity').textContent = this.maxCapacity;
        document.getElementById('progressFill').style.width = `${occupancyPercent}%`;
        document.getElementById('progressPercentage').textContent = `${occupancyPercent}%`;

        // Update stats
        document.getElementById('totalEntries').textContent = this.todayStats.entries;
        document.getElementById('totalExits').textContent = this.todayStats.exits;
        document.getElementById('tempExitCount').textContent = tempExitCount;

        // Update temporary exit list
        this.updateTempExitList();
        
        // Update history
        this.updateHistoryList();

        // Save to storage
        this.saveToStorage();
    }

    updateTempExitList() {
        const tempExitList = document.getElementById('tempExitList');
        const tempExitDevotees = this.currentDevotees.filter(d => d.status === 'temp_exit');

        if (tempExitDevotees.length === 0) {
            tempExitList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">✅</div>No temporary exits</div>';
            return;
        }

        tempExitList.innerHTML = tempExitDevotees.map(devotee => {
            const duration = this.calculateTempExitDuration(devotee.tempExitStart);
            const isLongExit = duration.minutes >= 30;
            
            return `
                <div class="temp-exit-item ${isLongExit ? 'temp-exit-alert' : ''}">
                    <div class="temp-exit-info">
                        <div class="temp-exit-name">${devotee.name}</div>
                        <div class="temp-exit-time">Exit: ${devotee.exitTime}</div>
                        <div class="temp-exit-duration">Out for: ${duration.text}</div>
                    </div>
                    <div class="temp-exit-actions">
                        <button class="btn btn--sm btn--secondary" onclick="vipManager.convertToFinalExit('${devotee.passId}')">
                            Final Exit
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateTempExitTimers() {
        this.updateTempExitList();
    }

    calculateTempExitDuration(startTime) {
        const now = new Date();
        const start = new Date(startTime);
        const diffMs = now - start;
        const minutes = Math.floor(diffMs / (1000 * 60));
        
        if (minutes < 60) {
            return { minutes, text: `${minutes} min` };
        } else {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            return { minutes, text: `${hours}h ${remainingMinutes}m` };
        }
    }

    updateHistoryList() {
        const historyList = document.getElementById('historyList');
        const recentHistory = this.entryHistory.slice(-10).reverse(); // Show last 10 entries

        if (recentHistory.length === 0) {
            historyList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div>No recent activities</div>';
            return;
        }

        historyList.innerHTML = recentHistory.map(entry => {
            const iconMap = {
                'check_in': { icon: '✅', class: 'entry' },
                'temp_exit': { icon: '🚻', class: 'temp' },
                'final_exit': { icon: '🚪', class: 'exit' },
                'reentry': { icon: '🔄', class: 'entry' }
            };
            
            const actionData = iconMap[entry.action] || { icon: '📝', class: 'entry' };
            
            return `
                <div class="history-item">
                    <div class="history-icon history-icon--${actionData.class}">
                        ${actionData.icon}
                    </div>
                    <div class="history-details">
                        <div class="history-name">${entry.name}</div>
                        <div class="history-action">${this.getActionText(entry.action)}</div>
                    </div>
                    <div class="history-time">${entry.time}</div>
                </div>
            `;
        }).join('');
    }

    getActionText(action) {
        const actionTexts = {
            'check_in': 'Checked In',
            'temp_exit': 'Temporary Exit',
            'final_exit': 'Final Exit',
            'reentry': 'Re-entry from Temp Exit'
        };
        return actionTexts[action] || action;
    }

    startScan() {
        // Hide any previous scan results first
        this.hideScanResult();
        
        // Show scanning modal
        document.getElementById('scanModal').classList.remove('hidden');
        
        // Simulate scanning delay and then show result
        setTimeout(() => {
            this.simulateScanResult();
        }, 2500);
    }

    simulateScanResult() {
        // Close scanning modal first
        this.closeScanModal();
        
        // Small delay to let modal close smoothly
        setTimeout(() => {
            // Randomly select a devotee or create a new one
            const randomDevotee = this.getRandomDevotee();
            this.currentScannedDevotee = randomDevotee;
            
            // Show scan result
            this.showScanResult(randomDevotee);
        }, 300);
    }

    getRandomDevotee() {
        const devoteePool = [...this.currentDevotees];
        
        // Add some additional mock devotees for demonstration
        const additionalDevotees = [
            { name: "Vrindavan Das", passId: "VIP-2024-005", remainingEntries: 3, status: "outside", type: "vip" },
            { name: "Radha Priya Devi", passId: "VIP-2024-006", remainingEntries: 2, status: "outside", type: "vip" }
        ];
        
        const allDevotees = [...devoteePool, ...additionalDevotees];
        return allDevotees[Math.floor(Math.random() * allDevotees.length)];
    }

    showScanResult(devotee) {
        const scannerResult = document.getElementById('scannerResult');
        const personName = document.getElementById('personName');
        const personId = document.getElementById('personId');
        const remainingEntries = document.getElementById('remainingEntries');
        
        // Update the displayed information
        personName.textContent = devotee.name;
        personId.textContent = devotee.passId;
        remainingEntries.textContent = `Remaining entries: ${devotee.remainingEntries}`;
        
        // Show/hide appropriate action buttons based on current status
        this.updateActionButtons(devotee);
        
        // Show the scanner result section
        scannerResult.style.display = 'block';
        
        // Scroll to the result section for better visibility
        scannerResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    updateActionButtons(devotee) {
        const checkInBtn = document.getElementById('checkInBtn');
        const tempExitBtn = document.getElementById('tempExitBtn');
        const finalExitBtn = document.getElementById('finalExitBtn');
        const reentryBtn = document.getElementById('reentryBtn');
        
        // Reset all buttons to visible first
        [checkInBtn, tempExitBtn, finalExitBtn, reentryBtn].forEach(btn => {
            btn.style.display = 'block';
        });
        
        // Hide inappropriate buttons based on status
        switch (devotee.status) {
            case 'checked_in':
                checkInBtn.style.display = 'none';
                reentryBtn.style.display = 'none';
                break;
            case 'temp_exit':
                checkInBtn.style.display = 'none';
                tempExitBtn.style.display = 'none';
                break;
            case 'outside':
                tempExitBtn.style.display = 'none';
                finalExitBtn.style.display = 'none';
                reentryBtn.style.display = 'none';
                break;
        }
    }

    performAction(action) {
        const devotee = this.currentScannedDevotee;
        if (!devotee) {
            this.showAlert('❌', 'Error', 'No devotee selected. Please scan a QR code first.');
            return;
        }
        
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
        
        // Find devotee in current list or add if new
        let existingDevoteeIndex = this.currentDevotees.findIndex(d => d.passId === devotee.passId);
        
        switch (action) {
            case 'check_in':
                if (devotee.remainingEntries <= 0) {
                    this.showAlert('❌', 'Entry Denied', 'No remaining entries for this pass.');
                    return;
                }
                
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'checked_in';
                    this.currentDevotees[existingDevoteeIndex].entryTime = timeString;
                    this.currentDevotees[existingDevoteeIndex].remainingEntries--;
                    delete this.currentDevotees[existingDevoteeIndex].tempExitStart;
                } else {
                    devotee.status = 'checked_in';
                    devotee.entryTime = timeString;
                    devotee.remainingEntries--;
                    this.currentDevotees.push(devotee);
                }
                
                this.todayStats.entries++;
                this.addToHistory(devotee.name, action, timeString);
                this.showAlert('✅', 'Check-in Successful', `${devotee.name} has been checked in.`);
                break;
                
            case 'temp_exit':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'temp_exit';
                    this.currentDevotees[existingDevoteeIndex].exitTime = timeString;
                    this.currentDevotees[existingDevoteeIndex].tempExitStart = now;
                }
                this.addToHistory(devotee.name, action, timeString);
                this.showAlert('🚻', 'Temporary Exit', `${devotee.name} is now on temporary exit.`);
                break;
                
            case 'final_exit':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'outside';
                    this.currentDevotees[existingDevoteeIndex].exitTime = timeString;
                    delete this.currentDevotees[existingDevoteeIndex].tempExitStart;
                }
                this.todayStats.exits++;
                this.addToHistory(devotee.name, action, timeString);
                this.showAlert('🚪', 'Final Exit', `${devotee.name} has exited the VIP section.`);
                break;
                
            case 'reentry':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'checked_in';
                    this.currentDevotees[existingDevoteeIndex].entryTime = timeString;
                    delete this.currentDevotees[existingDevoteeIndex].tempExitStart;
                }
                this.addToHistory(devotee.name, action, timeString);
                this.showAlert('🔄', 'Re-entry Successful', `${devotee.name} has re-entered from temporary exit.`);
                break;
        }
        
        // Hide scan result and update dashboard
        this.hideScanResult();
        this.updateDashboard();
    }

    convertToFinalExit(passId) {
        const devoteeIndex = this.currentDevotees.findIndex(d => d.passId === passId);
        if (devoteeIndex >= 0) {
            const devotee = this.currentDevotees[devoteeIndex];
            const now = new Date();
            const timeString = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
            
            devotee.status = 'outside';
            devotee.exitTime = timeString;
            delete devotee.tempExitStart;
            
            this.todayStats.exits++;
            this.addToHistory(devotee.name, 'final_exit', timeString);
            this.updateDashboard();
            this.showAlert('🚪', 'Converted to Final Exit', `${devotee.name} has been marked as final exit.`);
        }
    }

    addToHistory(name, action, time) {
        this.entryHistory.push({
            name,
            action,
            time,
            timestamp: Date.now()
        });
        
        // Keep only last 50 history entries
        if (this.entryHistory.length > 50) {
            this.entryHistory = this.entryHistory.slice(-50);
        }
    }

    hideScanResult() {
        document.getElementById('scannerResult').style.display = 'none';
        this.currentScannedDevotee = null;
    }

    closeScanModal() {
        document.getElementById('scanModal').classList.add('hidden');
    }

    showAlert(icon, title, message) {
        document.getElementById('alertIcon').textContent = icon;
        document.getElementById('alertTitle').textContent = title;
        document.getElementById('alertMessage').textContent = message;
        document.getElementById('alertModal').classList.remove('hidden');
    }

    closeAlertModal() {
        document.getElementById('alertModal').classList.add('hidden');
    }

    backupData() {
        const backupData = {
            devotees: this.currentDevotees,
            entryHistory: this.entryHistory,
            todayStats: this.todayStats,
            timestamp: new Date().toISOString(),
            maxCapacity: this.maxCapacity
        };
        
        try {
            // Create and download backup file
            const dataString = JSON.stringify(backupData, null, 2);
            const blob = new Blob([dataString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `iskcon-vip-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            // Show success message
            this.showAlert('💾', 'Backup Successful', 'Data has been successfully backed up to your device.');
        } catch (error) {
            console.error('Backup failed:', error);
            this.showAlert('❌', 'Backup Failed', 'Unable to create backup file. Please try again.');
        }
    }

    saveToStorage() {
        try {
            localStorage.setItem('devotees', JSON.stringify(this.currentDevotees));
            localStorage.setItem('entryHistory', JSON.stringify(this.entryHistory));
            localStorage.setItem('todayStats', JSON.stringify(this.todayStats));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    }

    loadFromStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            return null;
        }
    }

    startTimers() {
        // Update temp exit timers immediately
        this.updateTempExitTimers();
    }
}

// Global variable to access from HTML onclick handlers
let vipManager;

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    vipManager = new VIPManager();
});

// Handle visibility change to update timers when tab becomes visible
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && vipManager) {
        vipManager.updateTempExitTimers();
        vipManager.updateDashboard();
    }
});