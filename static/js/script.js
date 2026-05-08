document.addEventListener('DOMContentLoaded', () => {
    // 1. Live Clock
    const clockElement = document.getElementById('live-clock');
    
    function updateClock() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const ms = String(now.getMilliseconds()).padStart(3, '0');
        clockElement.textContent = `${hours}:${minutes}:${seconds}:${ms}`;
    }
    
    setInterval(updateClock, 47); // Update frequently for ms
    updateClock();

    // 2. Load Threat Board
    async function loadThreatBoard() {
        try {
            const response = await fetch('/api/threat-board');
            const data = await response.json();
            
            // Update meter
            const meterValue = document.getElementById('global-meter');
            const meterText = document.querySelector('.meter-value');
            meterValue.style.width = `${data.global_threat_level}%`;
            meterText.textContent = data.global_threat_level.toFixed(1);
            
            // Render active crises
            const container = document.getElementById('crises-container');
            container.innerHTML = '';
            
            data.active_crises.forEach(crisis => {
                const card = document.createElement('div');
                card.className = 'crisis-card';
                card.style.borderColor = crisis.severity_color;
                
                card.innerHTML = `
                    <div class="radar-ping" style="color: ${crisis.severity_color}"></div>
                    <div class="crisis-info">
                        <h4 style="color: ${crisis.severity_color}">${crisis.title}</h4>
                        <p>LOC: ${crisis.region}</p>
                    </div>
                    <div class="crisis-meta">
                        <div style="color: ${crisis.severity_color}">[${crisis.severity}]</div>
                        <div class="dim-text">${crisis.trend}</div>
                    </div>
                `;
                
                // Set the glowing left border
                const styleSheet = document.createElement("style");
                styleSheet.innerText = `.crisis-card-${crisis.id}::before { background-color: ${crisis.severity_color}; box-shadow: 0 0 10px ${crisis.severity_color}; }`;
                document.head.appendChild(styleSheet);
                card.classList.add(`crisis-card-${crisis.id}`);
                
                container.appendChild(card);
            });
        } catch (error) {
            console.error("Failed to load threat board", error);
        }
    }
    
    loadThreatBoard();

    // 3. Handle Assessment Submission
    const form = document.getElementById('assessment-form');
    const loadingState = document.getElementById('loading-state');
    const resultsDashboard = document.getElementById('results-dashboard');
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const location = document.getElementById('location').value;
        const crisisType = document.getElementById('crisis-type').value;
        
        // UI transitions
        form.classList.add('hidden');
        loadingState.classList.remove('hidden');
        resultsDashboard.classList.add('hidden');
        
        // Remove revealed class from cards to reset animation
        document.querySelectorAll('.result-card').forEach(card => card.classList.remove('revealed'));
        
        try {
            const response = await fetch('/api/assess', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location, crisis_type: crisisType })
            });
            
            const data = await response.json();
            
            if (data.error) {
                alert("SYSTEM ERROR: " + data.error);
                form.classList.remove('hidden');
                loadingState.classList.add('hidden');
                return;
            }
            
            renderResults(data);
            
            // Hide loading, show results
            loadingState.classList.add('hidden');
            resultsDashboard.classList.remove('hidden');
            
            // Generate Random Report ID
            document.getElementById('report-id').textContent = `ID: ${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
            
            // Trigger staggered animations
            triggerCardAnimations();
            
        } catch (error) {
            console.error("Assessment failed", error);
            alert("COMMUNICATION FAILURE. RETRY TRANSMISSION.");
            form.classList.remove('hidden');
            loadingState.classList.add('hidden');
        }
    });

    // 4. Render Results
    function renderResults(data) {
        // Set colors based on risk level
        const riskColors = {
            'CRITICAL': 'var(--critical-red)',
            'HIGH': 'var(--warning-amber)',
            'MODERATE': 'var(--warning-amber)',
            'LOW': 'var(--neon-green)'
        };
        const color = riskColors[data.risk_level] || 'var(--neon-green)';
        
        // Risk Card
        document.getElementById('result-level').textContent = data.risk_level;
        document.getElementById('result-level').style.color = color;
        document.querySelector('.outer-ring').style.borderColor = color;
        document.querySelector('.inner-ring').style.borderColor = color;
        
        animateScore(document.getElementById('result-score'), data.risk_score);
        
        // Timeline
        document.getElementById('result-timeline').textContent = data.timeline;
        
        // Lists
        populateList('result-actions', data.immediate_actions);
        populateList('result-checklist', data.survival_checklist);
        populateList('result-safe-zones', data.safe_zones);
        populateList('result-avoid-zones', data.avoid_zones);
        
        // Contacts
        const contactsBody = document.getElementById('result-contacts');
        contactsBody.innerHTML = '';
        data.emergency_contacts.forEach(contact => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${contact.name}</td>
                <td class="mono-data">${contact.number}</td>
                <td class="green-text">ONLINE</td>
            `;
            contactsBody.appendChild(tr);
        });
        
        // Typewriter Insight
        const insightEl = document.getElementById('result-insight');
        insightEl.innerHTML = '';
        typeWriterEffect(insightEl, data.ai_insight);
    }

    // Helper: Number Counter Animation
    function animateScore(element, target) {
        let current = 0;
        element.textContent = '0';
        const increment = target / 50; // 50 steps
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target;
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current);
            }
        }, 20);
    }

    // Helper: Populate styled lists
    function populateList(elementId, items) {
        const ul = document.getElementById(elementId);
        ul.innerHTML = '';
        if (!items || items.length === 0) return;
        
        items.forEach((item, index) => {
            const li = document.createElement('li');
            const prefix = String(index + 1).padStart(2, '0') + ' — ';
            li.innerHTML = `<span class="dim-text">${prefix}</span>${item}`;
            ul.appendChild(li);
        });
    }

    // Helper: Typewriter effect
    function typeWriterEffect(element, text) {
        let i = 0;
        element.innerHTML = '';
        element.style.minHeight = '100px';
        
        function type() {
            if (i < text.length) {
                element.innerHTML += text.charAt(i);
                i++;
                // Randomize typing speed for realism
                setTimeout(type, Math.random() * 30 + 10);
            }
        }
        setTimeout(type, 1000); // Wait a bit after cards reveal before typing
    }

    // Helper: Staggered card reveal
    function triggerCardAnimations() {
        const cards = document.querySelectorAll('.result-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('revealed');
            }, index * 100);
        });
    }
});
