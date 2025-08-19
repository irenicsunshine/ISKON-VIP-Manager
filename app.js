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

    initializeApp() {
        // Event listeners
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
        
        // CRITICAL - Bottom navigation functionality
        this.initializeBottomNav();
    }

    playScanSound() {
        // Scanning beep sound effect
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800; // Beep frequency
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        } catch (error) {
            // Fallback: silent operation if audio fails
            console.log('Audio not supported');
        }
    }
    
    playSuccessSound() {
        // Success chime - higher pitch
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 1000; // Higher pitch for success
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch (error) {
            console.log('Audio not supported');
        }
    }
    
    // Optional: Even better - play multiple success beeps
    playSuccessChime() {
        const frequencies = [800, 1000, 1200]; // Three ascending tones
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    
                    oscillator.frequency.value = freq;
                    gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
                    
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.15);
                } catch (error) {
                    console.log('Audio not supported');
                }
            }, index * 100); // Stagger the beeps
        });
    }
    
    
    initializeBottomNav() {
        const navItems = document.querySelectorAll('.nav-item');
        
        navItems.forEach((item, index) => {
            item.addEventListener('click', () => {
                // Remove active class from all items
                navItems.forEach(nav => nav.classList.remove('active'));
                // Add active class to clicked item
                item.classList.add('active');
                
                // Handle different navigation actions
                switch(index) {
                    case 0: // Home - scroll to top
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        break;
                    case 1: // Recent Activities - toggle section
                        this.toggleRecentActivities();
                        break;
                    case 2: // Bookmarks - future functionality
                        console.log('Bookmarks clicked');
                        break;
                    case 3: // Profile - future functionality
                        console.log('Profile clicked');
                        break;
                }
            });
        });
    }
    
    toggleRecentActivities() {
        const recentSection = document.getElementById('recentActivitiesSection');
        
        if (recentSection.style.display === 'none' || !recentSection.style.display) {
            // Show the section with smooth animation
            recentSection.style.display = 'block';
            recentSection.style.opacity = '0';
            recentSection.style.transform = 'translateY(20px)';
            
            // Animate in
            setTimeout(() => {
                recentSection.style.transition = 'all 0.3s ease';
                recentSection.style.opacity = '1';
                recentSection.style.transform = 'translateY(0)';
            }, 10);
            
            // Scroll to the section
            setTimeout(() => {
                recentSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
            
            // Update the history list with current data
            this.updateHistoryList();
            
        } else {
            // Hide the section with smooth animation
            recentSection.style.transition = 'all 0.3s ease';
            recentSection.style.opacity = '0';
            recentSection.style.transform = 'translateY(-20px)';
            
            setTimeout(() => {
                recentSection.style.display = 'none';
            }, 300);
        }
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

    updateDateTime() {
        const now = new Date();
        const timeOptions = { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit',
            hour12: true 
        };

        const timeElement = document.getElementById('currentTime');
        const dateElement = document.getElementById('currentDate');
        
        if (timeElement) {
            timeElement.textContent = now.toLocaleTimeString('en-IN', timeOptions);
        }
        if (dateElement) {
            dateElement.textContent = now.toLocaleDateString('en-IN', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            });
        }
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
        if (!tempExitList) {
            console.error('tempExitList element not found');
            return;
        }
        
        const tempExitDevotees = this.currentDevotees.filter(d => d.status === 'temp_exit');
    
        if (tempExitDevotees.length === 0) {
            tempExitList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">✅</div>
                    <div class="empty-state-text">No temporary exits</div>
                </div>
            `;
            return;
        }
    
        tempExitList.innerHTML = tempExitDevotees.map(devotee => {
            const duration = this.calculateTempExitDuration(devotee.tempExitStart);
            const isLongExit = duration.minutes >= 30;
            const isCritical = duration.minutes >= 60; // Over 1 hour
            
            return `
                <div class="booking-item temp-exit-item ${isLongExit ? 'temp-exit-alert' : ''} ${isCritical ? 'temp-exit-critical' : ''}">
                    <div class="booking-header">
                        <div>
                            <div class="booking-title">${devotee.name}</div>
                            <div class="booking-date">Exit Time: ${devotee.exitTime}</div>
                            <div class="temp-exit-duration">Out for: ${duration.text}</div>
                        </div>
                        <div class="booking-time ${isLongExit ? 'status--warning' : ''}">
                            ${this.getTempExitStatus(duration.minutes)}
                        </div>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar temp-exit-progress" style="width: ${Math.min(duration.minutes * 2, 100)}%"></div>
                    </div>
                    <div class="temp-exit-actions">
                        <button class="btn btn--sm btn--secondary" onclick="vipManager.handleReentryFromTemp('${devotee.passId}')">
                            🔄 Re-entry
                        </button>
                        <button class="btn btn--sm btn--danger" onclick="vipManager.convertToFinalExit('${devotee.passId}')">
                            🚪 Final Exit
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    calculateTempExitDuration(startTime) {
        const now = new Date();
        const start = new Date(startTime);
        const diffMs = now - start;
        const minutes = Math.floor(diffMs / (1000 * 60));
        
        if (minutes < 1) {
            return { minutes: 0, text: 'Just now' };
        } else if (minutes < 60) {
            return { minutes, text: `${minutes} min` };
        } else {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            return { 
                minutes, 
                text: remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h` 
            };
        }
    }
    
    getTempExitStatus(minutes) {
        if (minutes >= 60) {
            return '🚨 Critical Exit'; // Over 1 hour
        } else if (minutes >= 30) {
            return '⚠️ Long Exit'; // Over 30 minutes
        } else if (minutes >= 15) {
            return '⏰ Extended Exit'; // Over 15 minutes
        } else {
            return '🚻 Temp Exit'; // Normal
        }
    }
    
    handleReentryFromTemp(passId) {
        const devoteeIndex = this.currentDevotees.findIndex(d => d.passId === passId);
        if (devoteeIndex >= 0) {
            const devotee = this.currentDevotees[devoteeIndex];
            const now = new Date();
            const timeString = now.toLocaleTimeString('en-IN', { 
                hour: '2-digit', 
                minute: '2-digit', 
                hour12: true 
            });
            
            // Update devotee status
            devotee.status = 'checked_in';
            devotee.entryTime = timeString;
            delete devotee.tempExitStart; // Remove temp exit timestamp
            delete devotee.exitTime;
            
            // Add to history
            this.addToHistory(devotee.name, 'reentry', timeString, devotee.passId);
            
            // Update dashboard
            this.updateDashboard();
            
            // Show success alert
            this.showAlert('🔄', 'Re-entry Successful', `${devotee.name} has re-entered from temporary exit.`);
        }
    }
    
    convertToFinalExit(passId) {
        const devoteeIndex = this.currentDevotees.findIndex(d => d.passId === passId);
        if (devoteeIndex >= 0) {
            const devotee = this.currentDevotees[devoteeIndex];
            const now = new Date();
            const timeString = now.toLocaleTimeString('en-IN', { 
                hour: '2-digit', 
                minute: '2-digit', 
                hour12: true 
            });
            
            // Update devotee status
            devotee.status = 'outside';
            devotee.exitTime = timeString;
            delete devotee.tempExitStart; // Remove temp exit timestamp
            
            // Update stats
            this.todayStats.exits++;
            
            // Add to history
            this.addToHistory(devotee.name, 'final_exit', timeString, devotee.passId);
            
            // Update dashboard
            this.updateDashboard();
            
            // Show success alert
            this.showAlert('🚪', 'Final Exit', `${devotee.name} has been marked as final exit.`);
        }
    }
    
    // Enhanced timer to update temporary exits every minute
    updateTempExitTimers() {
        this.updateTempExitList();
        
        // Also update the temp exit count in the main dashboard
        const tempExitCount = this.currentDevotees.filter(d => d.status === 'temp_exit').length;
        const tempExitCountEl = document.getElementById('tempExitCount');
        if (tempExitCountEl) {
            tempExitCountEl.textContent = tempExitCount;
        }
    }
    
    updateHistoryList() {
        const historyList = document.getElementById('historyList');
        if (!historyList) return;
        
        const recentHistory = this.entryHistory.slice(-10).reverse(); // Show last 10 entries

        if (recentHistory.length === 0) {
            historyList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div>No recent activities</div>';
            return;
        }

        historyList.innerHTML = recentHistory.map(entry => {
            const iconMap = {
                'check_in': { icon: '✅', class: 'entry' },
                'temp_exit': { icon: '🚻', class: 'exit' },
                'final_exit': { icon: '🚪', class: 'exit' },
                'reentry': { icon: '🔄', class: 'entry' }
            };
            
            const actionData = iconMap[entry.action] || { icon: '📝', class: 'entry' };
            
            return `
                <div class="history-item">
                    <div class="history-time">${entry.time}</div>
                    <div class="history-action">
                        <div class="history-icon history-icon--${actionData.class}">
                            ${actionData.icon}
                        </div>
                        <div class="history-details">
                            <strong>${entry.name}</strong> ${this.getActionText(entry.action)}
                            <div class="history-meta">${entry.passId || 'VIP Pass'}</div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    getActionText(action) {
        const actionTexts = {
            'check_in': 'checked in',
            'temp_exit': 'temporary exit',
            'final_exit': 'final exit',
            'reentry': 're-entered'
        };
        return actionTexts[action] || action;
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
                this.addToHistory(devotee.name, action, timeString, devotee.passId);
                this.showAlert('✅', 'Check-in Successful', `${devotee.name} has been checked in.`);
                break;
                
            case 'temp_exit':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'temp_exit';
                    this.currentDevotees[existingDevoteeIndex].exitTime = timeString;
                    this.currentDevotees[existingDevoteeIndex].tempExitStart = now;
                }
                this.addToHistory(devotee.name, action, timeString, devotee.passId);
                this.showAlert('🚻', 'Temporary Exit', `${devotee.name} is now on temporary exit.`);
                break;
                
            case 'final_exit':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'outside';
                    this.currentDevotees[existingDevoteeIndex].exitTime = timeString;
                    delete this.currentDevotees[existingDevoteeIndex].tempExitStart;
                }
                this.todayStats.exits++;
                this.addToHistory(devotee.name, action, timeString, devotee.passId);
                this.showAlert('🚪', 'Final Exit', `${devotee.name} has exited the VIP section.`);
                break;
                
            case 'reentry':
                if (existingDevoteeIndex >= 0) {
                    this.currentDevotees[existingDevoteeIndex].status = 'checked_in';
                    this.currentDevotees[existingDevoteeIndex].entryTime = timeString;
                    delete this.currentDevotees[existingDevoteeIndex].tempExitStart;
                }
                this.addToHistory(devotee.name, action, timeString, devotee.passId);
                this.showAlert('🔄', 'Re-entry Successful', `${devotee.name} has re-entered from temporary exit.`);
                break;
        }
        
        // Hide scan result and update dashboard
        this.hideScanResult();
        this.updateDashboard();
    }

    addToHistory(name, action, time, passId) {
        this.entryHistory.push({
            name,
            action,
            time,
            passId,
            timestamp: Date.now()
        });
        
        // Keep only last 50 history entries
        if (this.entryHistory.length > 50) {
            this.entryHistory = this.entryHistory.slice(-50);
        }
    }

    startScan() {
        // Hide any previous scan results first
        this.hideScanResult();
        
        // Show scanning modal with realistic animation
        this.showScanModal();
        
        // Simulate realistic scanning process
        setTimeout(() => {
            this.simulateScanning();
        }, 500); // Small delay to show modal first
    }
    
    showScanModal() {
        const modal = document.getElementById('scanModal');
        const scannerFrame = modal.querySelector('.scanner-frame');
        const instruction = modal.querySelector('.scan-instruction');
        
        // Show modal
        modal.classList.remove('hidden');
        modal.classList.add('active');
        
        // Reset scanner state
        if (scannerFrame) {
            scannerFrame.innerHTML = `
                <div class="scanner-line"></div>
                <div class="scanner-corners">
                    <div class="corner top-left"></div>
                    <div class="corner top-right"></div>
                    <div class="corner bottom-left"></div>
                    <div class="corner bottom-right"></div>
                </div>
                <div class="scanner-viewfinder">
                    <div class="scanning-text">Scanning...</div>
                </div>
            `;
        }
        
        if (instruction) {
            instruction.textContent = 'Position QR code within the frame';
            instruction.style.color = 'var(--text-light)';
        }
    }
    
    simulateScanning() {
        const modal = document.getElementById('scanModal');
        const instruction = modal.querySelector('.scan-instruction');
        const scannerFrame = modal.querySelector('.scanner-frame');
        
        // Phase 1: Scanning animation (2 seconds)
        if (instruction) {
            instruction.textContent = 'Scanning QR Code...';
            instruction.style.color = 'var(--gold-bright)';
        }
        
        // 🔊 ADD SCANNING SOUND EFFECT
        this.playScanSound();
        
        // Phase 2: Found QR code (after 2 seconds)
        setTimeout(() => {
            if (instruction) {
                instruction.textContent = 'QR Code Found!';
                instruction.style.color = '#10B981'; // Green color
            }
            
            // Add success visual effect
            if (scannerFrame) {
                scannerFrame.style.borderColor = '#10B981';
                scannerFrame.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.5)';
            }
            
            // 🔊 ADD SUCCESS SOUND EFFECT
            this.playSuccessChime(); // or this.playSuccessSound() for single beep
            
            // Phase 3: Auto close and show result (after 1 more second)
            setTimeout(() => {
                this.closeScanModal();
                
                // Small delay before showing result for smooth transition
                setTimeout(() => {
                    this.simulateScanResult();
                }, 300);
            }, 1000);
            
        }, 2000);
    }
    
    
    simulateScanResult() {
        // Randomly select a devotee for demonstration
        const randomDevotee = this.getRandomDevotee();
        this.currentScannedDevotee = randomDevotee;
        
        // Show scan result with animation
        this.showScanResult(randomDevotee);
    }
    
    closeScanModal() {
        const modal = document.getElementById('scanModal');
        if (modal) {
            modal.classList.remove('active');
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 300);
        }
    }
    
    getRandomDevotee() {
        const devoteePool = [...this.currentDevotees];
        
        // Add more mock devotees for better demonstration
        const additionalDevotees = [
            { name: "Vrindavan Das", passId: "VIP-2024-005", remainingEntries: 3, status: "outside", type: "vip" },
            { name: "Radha Priya Devi", passId: "VIP-2024-006", remainingEntries: 2, status: "outside", type: "vip" },
            { name: "Krishna Bhakta", passId: "VIP-2024-007", remainingEntries: 4, status: "outside", type: "vip" },
            { name: "Gopi Devi", passId: "VIP-2024-008", remainingEntries: 1, status: "temp_exit", type: "vip" }
        ];
        
        const allDevotees = [...devoteePool, ...additionalDevotees];
        return allDevotees[Math.floor(Math.random() * allDevotees.length)];
    }
    
    showScanResult(devotee) {
        const scannerResult = document.getElementById('scannerResult');
        const personName = document.getElementById('personName');
        const personId = document.getElementById('personId');
        const remainingEntries = document.getElementById('remainingEntries');
        
        if (personName) personName.textContent = devotee.name;
        if (personId) personId.textContent = devotee.passId;
        if (remainingEntries) remainingEntries.textContent = `Remaining entries: ${devotee.remainingEntries}`;
        
        this.updateActionButtons(devotee);
        
        if (scannerResult) {
            scannerResult.style.display = 'block';
            scannerResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
    
    updateActionButtons(devotee) {
        const checkInBtn = document.getElementById('checkInBtn');
        const tempExitBtn = document.getElementById('tempExitBtn');
        const finalExitBtn = document.getElementById('finalExitBtn');
        const reentryBtn = document.getElementById('reentryBtn');
        
        [checkInBtn, tempExitBtn, finalExitBtn, reentryBtn].forEach(btn => {
            if (btn) btn.style.display = 'block';
        });
        
        switch (devotee.status) {
            case 'checked_in':
                if (checkInBtn) checkInBtn.style.display = 'none';
                if (reentryBtn) reentryBtn.style.display = 'none';
                break;
            case 'temp_exit':
                if (checkInBtn) checkInBtn.style.display = 'none';
                if (tempExitBtn) tempExitBtn.style.display = 'none';
                break;
            case 'outside':
                if (tempExitBtn) tempExitBtn.style.display = 'none';
                if (finalExitBtn) finalExitBtn.style.display = 'none';
                if (reentryBtn) reentryBtn.style.display = 'none';
                break;
        }
    }
    
    hideScanResult() {
        const scannerResult = document.getElementById('scannerResult');
        if (scannerResult) {
            scannerResult.style.display = 'none';
        }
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

    updateTempExitTimers() {
        this.updateTempExitList();
    }

    startTimers() {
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
