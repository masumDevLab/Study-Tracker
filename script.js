
const days = [
    { key:'mon', label:'Monday'   },
    { key:'tue', label:'Tuesday'  },
    { key:'wed', label:'Wednesday'},
    { key:'thu', label:'Thursday' },
    { key:'fri', label:'Friday'   },
    { key:'sat', label:'Saturday' },
    { key:'sun', label:'Sunday'   },
];

const STORAGE_KEY = 'masumStudyTrackerV1';

function getCheckboxKey(cb){
    const day = cb.dataset.day;
    const type = cb.classList.contains('habit-checkbox') ? 'habit' : 'task';
    const list = Array.from(document.querySelectorAll(`.${type}-checkbox[data-day="${day}"]`));
    const index = list.indexOf(cb);
    return `${day}-${type}-${index}`;
}

function saveState(){
    if (typeof localStorage === 'undefined') return;

    const state = {
        hours: {},
        checks: {}
    };

    // save hours
    days.forEach(d => {
        const input = document.getElementById(`hours-${d.key}`);
        state.hours[d.key] = input ? (parseFloat(input.value) || 0) : 0;
    });

    // save checkboxes
    document.querySelectorAll('.habit-checkbox, .task-checkbox').forEach(cb => {
        const key = getCheckboxKey(cb);
        state.checks[key] = cb.checked;
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState(){
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return;

    try{
        const state = JSON.parse(raw);
        if(state.hours){
            days.forEach(d => {
                const input = document.getElementById(`hours-${d.key}`);
                if(input && typeof state.hours[d.key] === 'number'){
                    input.value = state.hours[d.key];
                }
            });
        }
        if(state.checks){
            document.querySelectorAll('.habit-checkbox, .task-checkbox').forEach(cb => {
                const key = getCheckboxKey(cb);
                if(key in state.checks){
                    cb.checked = !!state.checks[key];
                }
            });
        }
    }catch(e){
        console.error('Failed to load tracker state', e);
    }
}

function updateDayProgress(dayKey){
    const checkboxes = document.querySelectorAll(
        `.habit-checkbox[data-day="${dayKey}"], .task-checkbox[data-day="${dayKey}"]`
    );
    const total = checkboxes.length;
    let done = 0;
    checkboxes.forEach(cb => { if(cb.checked) done++; });

    const percent = total > 0 ? Math.round(done / total * 100) : 0;

    const donut = document.querySelector(`.day-donut[data-day="${dayKey}"]`);
    if(donut){
        donut.style.setProperty('--value', percent);
        const span = donut.querySelector('span');
        if(span) span.textContent = percent + '%';
    }

    const completedSpan = document.querySelector(`.day-completed[data-day="${dayKey}"]`);
    const totalSpan     = document.querySelector(`.day-total[data-day="${dayKey}"]`);
    if(completedSpan && totalSpan){
        completedSpan.textContent = done;
        totalSpan.textContent = total;
    }
}

function updateWeeklySummary(){
    let totalHabits = 0;
    let totalHabitsDone = 0;
    let totalTasks = 0;
    let totalTasksDone = 0;
    let totalHours = 0;

    days.forEach(d => {
        const habits = document.querySelectorAll(`.habit-checkbox[data-day="${d.key}"]`);
        const tasks  = document.querySelectorAll(`.task-checkbox[data-day="${d.key}"]`);
        const habitsDone = document.querySelectorAll(`.habit-checkbox[data-day="${d.key}"]:checked`);
        const tasksDone  = document.querySelectorAll(`.task-checkbox[data-day="${d.key}"]:checked`);

        totalHabits += habits.length;
        totalTasks  += tasks.length;
        totalHabitsDone += habitsDone.length;
        totalTasksDone  += tasksDone.length;

        const hoursInput = document.getElementById(`hours-${d.key}`);
        const hours = hoursInput ? parseFloat(hoursInput.value) || 0 : 0;
        totalHours += hours;

        const bar = document.getElementById(`bar-${d.key}`);
        const label = document.getElementById(`hours-label-${d.key}`);
        if(bar){
            const h = Math.min(hours * 18, 150);  // scale
            bar.style.height = h + 'px';
        }
        if(label){
            label.textContent = hours.toFixed(1) + 'h';
        }
    });

    const totalItems = totalHabits + totalTasks;
    const completedItems = totalHabitsDone + totalTasksDone;
    const percent = totalItems > 0 ? Math.round(completedItems / totalItems * 100) : 0;

    const weeklyDonut = document.getElementById('weeklyDonut');
    const weeklyPercent = document.getElementById('weeklyPercent');
    if(weeklyDonut && weeklyPercent){
        weeklyDonut.style.setProperty('--value', percent);
        weeklyPercent.textContent = percent + '%';
    }

    document.getElementById('weeklyHabitsDone').textContent  = totalHabitsDone;
    document.getElementById('weeklyHabitsTotal').textContent = totalHabits;
    document.getElementById('weeklyTasksDone').textContent   = totalTasksDone;
    document.getElementById('weeklyTasksTotal').textContent  = totalTasks;
    document.getElementById('weeklyHoursTotal').textContent  = totalHours.toFixed(1);
}

window.addEventListener('DOMContentLoaded', () => {
    // Load saved state first
    loadState();

    // Attach listeners for checkboxes (auto-save)
    document.querySelectorAll('.habit-checkbox, .task-checkbox').forEach(cb => {
        cb.addEventListener('change', () => {
            const dayKey = cb.dataset.day;
            updateDayProgress(dayKey);
            updateWeeklySummary();
            saveState();
        });
    });

    // Attach listeners for hours inputs (auto-save)
    document.querySelectorAll('.hours-input').forEach(input => {
        input.addEventListener('input', () => {
            updateWeeklySummary();
            saveState();
        });
    });

    // Initial calculation after applying loaded state
    days.forEach(d => updateDayProgress(d.key));
    updateWeeklySummary();
});
