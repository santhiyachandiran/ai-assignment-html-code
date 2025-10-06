// Traffic optimization algorithm (converted from Python)
const priority = {
    "emergency": 100,
    "truck": 10,
    "four_wheeler": 5,
    "two_wheeler": 2
};

const clearTime = {
    "emergency": 2,
    "truck": 4,
    "four_wheeler": 3,
    "two_wheeler": 3
};

// Vehicle emojis for 3D-like visualization
const vehicleEmojis = {
    "two_wheeler": "🏍️",
    "four_wheeler": "🚗",
    "truck": "🚛",
    "emergency": "🚑"
};

function heuristic(state) {
    let score = 0;
    for (let direction in state) {
        for (let vehicleType in state[direction]) {
            score += priority[vehicleType] * state[direction][vehicleType];
        }
    }
    return score;
}

function isGoal(state) {
    for (let direction in state) {
        for (let vehicleType in state[direction]) {
            if (state[direction][vehicleType] > 0) {
                return false;
            }
        }
    }
    return true;
}

function clearTraffic(state, direction) {
    const newState = JSON.parse(JSON.stringify(state));
    let timeTaken = 0;
    
    for (let vehicleType in newState[direction]) {
        timeTaken += newState[direction][vehicleType] * clearTime[vehicleType];
        newState[direction][vehicleType] = 0;
    }
    
    return { newState, timeTaken };
}

function nextDirectionPriority(currentState) {
    // Step 1: Pick direction with max emergency vehicles
    const emergencyDirs = {};
    for (let direction in currentState) {
        if (currentState[direction]["emergency"] > 0) {
            emergencyDirs[direction] = currentState[direction]["emergency"];
        }
    }
    
    if (Object.keys(emergencyDirs).length > 0) {
        return Object.keys(emergencyDirs).reduce((a, b) => 
            emergencyDirs[a] > emergencyDirs[b] ? a : b
        );
    }
    
    // Step 2: Fallback to weighted traffic
    const weightedScores = {};
    for (let direction in currentState) {
        weightedScores[direction] = 0;
        for (let vehicleType in currentState[direction]) {
            weightedScores[direction] += priority[vehicleType] * currentState[direction][vehicleType];
        }
    }
    
    return Object.keys(weightedScores).reduce((a, b) => 
        weightedScores[a] > weightedScores[b] ? a : b
    );
}

function aStarPath(initialState) {
    const frontier = [];
    const visited = new Set();
    
    frontier.push({
        cost: heuristic(initialState),
        path: [],
        state: initialState,
        totalTime: 0
    });
    
    while (frontier.length > 0) {
        // Sort by cost (simple priority queue)
        frontier.sort((a, b) => a.cost - b.cost);
        const current = frontier.shift();
        
        if (isGoal(current.state)) {
            return { path: current.path, totalTime: current.totalTime };
        }
        
        const stateKey = JSON.stringify(current.state);
        if (visited.has(stateKey)) {
            continue;
        }
        visited.add(stateKey);
        
        const direction = nextDirectionPriority(current.state);
        const { newState, timeTaken } = clearTraffic(current.state, direction);
        const newPath = [...current.path, { direction, timeTaken }];
        const cost = heuristic(newState) + newPath.length;
        
        frontier.push({
            cost,
            path: newPath,
            state: newState,
            totalTime: current.totalTime + timeTaken
        });
    }
    
    return { path: [], totalTime: 0 };
}

function getUserInput() {
    const directions = ["North", "South", "East", "West"];
    const state = {};
    
    for (let direction of directions) {
        const dirLower = direction.toLowerCase();
        state[direction] = {
            "two_wheeler": parseInt(document.getElementById(`${dirLower}-two`).value) || 0,
            "four_wheeler": parseInt(document.getElementById(`${dirLower}-four`).value) || 0,
            "truck": parseInt(document.getElementById(`${dirLower}-truck`).value) || 0,
            "emergency": parseInt(document.getElementById(`${dirLower}-emergency`).value) || 0
        };
    }
    
    return state;
}

function updateVehicleVisualization(state) {
    const directions = ["North", "South", "East", "West"];
    
    directions.forEach(direction => {
        const lane = document.querySelector(`.${direction.toLowerCase()}-lane`);
        lane.innerHTML = '';
        
        // Add vehicle icons based on count
        for (let vehicleType in state[direction]) {
            const count = state[direction][vehicleType];
            for (let i = 0; i < Math.min(count, 15); i++) { // Show up to 15 vehicles
                const vehicleIcon = document.createElement('span');
                vehicleIcon.className = 'vehicle-icon';
                vehicleIcon.textContent = vehicleEmojis[vehicleType];
                vehicleIcon.style.animationDelay = `${i * 0.1}s`;
                lane.appendChild(vehicleIcon);
            }
            
            // Show count if more than 15
            if (count > 15) {
                const countBadge = document.createElement('span');
                countBadge.textContent = `+${count - 15}`;
                countBadge.style.fontSize = '0.6rem';
                countBadge.style.background = '#667eea';
                countBadge.style.color = 'white';
                countBadge.style.padding = '1px 4px';
                countBadge.style.borderRadius = '8px';
                countBadge.style.margin = '1px';
                lane.appendChild(countBadge);
            }
        }
    });
}

function updateTrafficLight(direction, color) {
    const lightContainer = document.querySelector(`.${direction.toLowerCase()}-light`);
    const lights = lightContainer.querySelectorAll('.light');
    
    // Reset all lights
    lights.forEach(light => light.classList.remove('active'));
    
    // Activate the specified color
    const targetLight = lightContainer.querySelector(`.${color}`);
    if (targetLight) {
        targetLight.classList.add('active');
    }
}

function animateTrafficSequence(path) {
    let stepIndex = 0;
    
    function nextStep() {
        if (stepIndex >= path.length) {
            // Reset all lights to red
            ["North", "South", "East", "West"].forEach(dir => {
                updateTrafficLight(dir, "red");
            });
            return;
        }
        
        const step = path[stepIndex];
        
        // Set all lights to red first
        ["North", "South", "East", "West"].forEach(dir => {
            updateTrafficLight(dir, "red");
        });
        
        // Set current direction to green
        updateTrafficLight(step.direction, "green");
        
        // Highlight current step in timeline
        const timelineSteps = document.querySelectorAll('.timeline-step');
        timelineSteps.forEach((step, index) => {
            step.style.background = index === stepIndex ? 
                'linear-gradient(145deg, #667eea, #764ba2)' : 
                'linear-gradient(145deg, #f7fafc, #edf2f7)';
            step.style.color = index === stepIndex ? 'white' : '#2d3748';
        });
        
        stepIndex++;
        setTimeout(nextStep, step.timeTaken * 200); // Scaled time for demo
    }
    
    nextStep();
}

function displayResults(firstGreen, path, totalTime) {
    // Show results panel
    document.getElementById('results-panel').style.display = 'block';
    
    // Update result values
    document.getElementById('first-green').textContent = firstGreen;
    document.getElementById('total-time').textContent = `${totalTime} seconds`;
    document.getElementById('optimal-path').textContent = 
        path.map(step => step.direction).join(' → ');
    
    // Create timeline
    const timeline = document.getElementById('timeline');
    timeline.innerHTML = '';
    
    path.forEach((step, index) => {
        const timelineStep = document.createElement('div');
        timelineStep.className = 'timeline-step';
        timelineStep.innerHTML = `
            <div class="step-number">${index + 1}</div>
            <div class="step-content">
                <div class="step-direction">GREEN for ${step.direction}</div>
                <div class="step-time">${step.timeTaken} seconds</div>
            </div>
        `;
        timeline.appendChild(timelineStep);
    });
    
    // Start traffic light animation
    setTimeout(() => animateTrafficSequence(path), 1000);
}

function optimizeTraffic() {
    const state = getUserInput();
    
    // Check if any traffic exists
    let hasTraffic = false;
    for (let direction in state) {
        for (let vehicleType in state[direction]) {
            if (state[direction][vehicleType] > 0) {
                hasTraffic = true;
                break;
            }
        }
        if (hasTraffic) break;
    }
    
    if (!hasTraffic) {
        alert('Please enter some traffic data first!');
        return;
    }
    
    // Update visualization
    updateVehicleVisualization(state);
    
    // Calculate optimization
    const firstGreen = nextDirectionPriority(state);
    const { path, totalTime } = aStarPath(state);
    
    // Display results
    displayResults(firstGreen, path, totalTime);
    
    // Scroll to results
    document.getElementById('results-panel').scrollIntoView({ 
        behavior: 'smooth' 
    });
}

// Add some sample data on page load
window.addEventListener('load', () => {
    // Sample traffic data with higher counts
    document.getElementById('north-two').value = '8';
    document.getElementById('north-four').value = '5';
    document.getElementById('north-truck').value = '2';
    document.getElementById('north-emergency').value = '1';
    
    document.getElementById('south-two').value = '6';
    document.getElementById('south-four').value = '7';
    document.getElementById('south-truck').value = '1';
    document.getElementById('south-emergency').value = '2';
    
    document.getElementById('east-two').value = '4';
    document.getElementById('east-four').value = '6';
    document.getElementById('east-truck').value = '3';
    document.getElementById('east-emergency').value = '0';
    
    document.getElementById('west-two').value = '9';
    document.getElementById('west-four').value = '4';
    document.getElementById('west-truck').value = '2';
    document.getElementById('west-emergency').value = '1';
});

// Add input validation and real-time updates
document.addEventListener('input', (e) => {
    if (e.target.type === 'number') {
        // Ensure non-negative values
        if (e.target.value < 0) {
            e.target.value = 0;
        }
        
        // Update visualization in real-time
        const state = getUserInput();
        updateVehicleVisualization(state);
    }
});