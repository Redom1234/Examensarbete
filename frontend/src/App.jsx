import { useEffect, useState, useMemo } from "react";

const API_BASE_URL = "http://localhost:8001";

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60)
        .toString()
        .padStart(1, "0");
    const secs = (seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
}

function generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

function formatDuration(seconds) {
    if (!seconds || seconds === 0) return "0m";
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
        return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
}

function WorkoutSummaryView({ workoutData, workoutCount = 5, onClose, onShare }) {
    // Calculate statistics
    const totalSets = workoutData.exercises?.reduce((acc, ex) => {
        return acc + (ex.sets?.filter(s => s.completed).length || 0);
    }, 0) || 0;

    // Get exercises with set counts
    const exerciseSummary = workoutData.exercises?.map(ex => {
        const completedSets = ex.sets?.filter(s => s.completed).length || 0;
        return {
            name: ex.name,
            setCount: completedSets
        };
    }).filter(ex => ex.setCount > 0) || [];

    // Find best set for each exercise
    const bestSets = workoutData.exercises?.map(ex => {
        const completedSets = ex.sets?.filter(s => s.completed) || [];
        if (completedSets.length === 0) return null;

        const isCardio = ex.group === "Cardio";
        if (isCardio) {
            // For cardio, show the time
            const bestTime = completedSets[0]?.time || "";
            return bestTime ? `${bestTime}` : null;
        } else {
            // For strength exercises, find highest weight × reps
            let best = null;
            completedSets.forEach(set => {
                const weight = parseFloat(set.weight) || 0;
                const reps = parseFloat(set.reps) || 0;
                if (weight > 0 && reps > 0) {
                    if (!best || (weight * reps) > (parseFloat(best.weight) * parseFloat(best.reps))) {
                        best = { weight: set.weight, reps: set.reps };
                    }
                }
            });
            return best ? `+${best.weight} kg × ${best.reps}` : null;
        }
    }).filter(Boolean) || [];

    // Calculate total weight (weight × reps summed)
    const totalWeight = workoutData.exercises?.reduce((acc, ex) => {
        const completedSets = ex.sets?.filter(s => s.completed) || [];
        return acc + completedSets.reduce((setAcc, set) => {
            const weight = parseFloat(set.weight) || 0;
            const reps = parseFloat(set.reps) || 0;
            return setAcc + (weight * reps);
        }, 0);
    }, 0) || 0;

    const formattedDate = workoutData.completedAt
        ? new Date(workoutData.completedAt).toLocaleString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
        : new Date().toLocaleString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-white overflow-y-auto animate-slideUp">
            <div className="w-full max-w-2xl px-4 py-4">
                {/* Header with close button */}
                <div className="mb-4 flex items-center justify-between">
                    <button
                        onClick={onClose}
                        className="flex h-12 w-12 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 transition-colors"
                        aria-label="Close"
                    >
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    <div></div>
                </div>

                {/* Congratulations */}
                <h1 className="mb-8 text-center text-3xl font-bold text-gray-900">
                    Workout Done!
                </h1>

                {/* Workout Summary Card */}
                <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                    {/* Workout name and date */}
                    <h2 className="mb-1 text-lg font-semibold text-gray-900">
                        {workoutData.name || "Workout"}
                    </h2>
                    <p className="mb-6 text-sm text-gray-500">{formattedDate}</p>

                    {/* Sets and Best Set columns */}
                    <div className="mb-6 grid grid-cols-2 gap-8">
                        {/* Sets column */}
                        <div>
                            <h3 className="mb-3 text-sm font-semibold text-gray-700">Sets</h3>
                            <div className="space-y-2">
                                {exerciseSummary.map((ex, idx) => (
                                    <div key={idx} className="text-sm text-gray-600">
                                        {ex.setCount} × {ex.name}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Best set column */}
                        <div>
                            <h3 className="mb-3 text-sm font-semibold text-gray-700">Best set</h3>
                            <div className="space-y-2">
                                {bestSets.map((best, idx) => (
                                    <div key={idx} className="text-sm text-gray-600">
                                        {best}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Stats footer */}
                    <div className="flex items-center gap-4 border-t border-gray-100 pt-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                            </svg>
                            <span>{formatDuration(workoutData.durationSeconds)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                                <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                                <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                            </svg>
                            <span>{Math.round(totalWeight)} kg</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span>0 PRs</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function BottomNav({ activeTab = "workout", onChange }) {
    const tabs = [
        { key: "history", label: "History" },
        { key: "workout", label: "Workout" },
        { key: "progress", label: "Progress" },
        { key: "exercises", label: "Exercises" },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-bottom-bar text-xs text-tab-inactive">
            <div className="mx-auto flex max-w-5xl items-center justify-around py-2">
                {tabs.map((tab) => {
                    const isActive = tab.key === activeTab;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => onChange && onChange(tab.key)}
                            className={`flex flex-col items-center gap-1 ${isActive ? "text-tab-active" : "text-tab-inactive"
                                }`}
                        >
                            <span
                                className={`h-5 w-5 rounded-full ${isActive ? "bg-tab-active" : "border border-tab-inactive"
                                    }`}
                            />
                            <span className={isActive ? "font-semibold" : ""}>
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}

function ExerciseSetRow({
    setNumber,
    exercise,
    onSetComplete,
    onSetUpdate,
    onAddSet,
    onRemoveSet,
    isLastSet,
    setData,
    previousData,
    showRestTimer,
    restTimerSeconds,
    onTimerClick,
    isTemplate = false,
    totalSets = 1,
    restTimeValue = 120,
    onRestTimeClick,
    isActiveRestTimer = false,
}) {
    const weight = setData?.weight || "";
    const reps = setData?.reps || "";
    const time = setData?.time || "";
    const isCompleted = setData?.completed || false;

    const isCardio = exercise.group === "Cardio";

    const handleUpdate = (field, value) => {
        onSetUpdate({
            weight: field === "weight" ? value : weight,
            reps: field === "reps" ? value : reps,
            time: field === "time" ? value : time,
            completed: isCompleted,
        });
    };

    const handleComplete = () => {
        const newCompleted = !isCompleted;
        onSetComplete({
            weight: weight,
            reps: reps,
            time: time,
            completed: newCompleted,
            targetRestTime: setData?.targetRestTime,
        });
    };

    const formatPrevious = () => {
        if (isCardio) {
            if (previousData && previousData.time) {
                return previousData.time;
            }
            return "—";
        }
        if (!previousData) return "+1 kg x 1";
        if (previousData.weight && previousData.reps) {
            return `+${previousData.weight} kg x ${previousData.reps}`;
        }
        return "+1 kg x 1";
    };

    return (
        <div className="mb-4">
            <div className="mb-2 grid grid-cols-5 gap-2 items-center">
                <div className="text-sm font-medium">{setNumber}</div>
                <div className="text-sm text-gray-500">{formatPrevious()}</div>
                {isCardio ? (
                    <>
                        <input
                            type="number"
                            value={time}
                            onChange={(e) => handleUpdate("time", e.target.value)}
                            disabled={isCompleted}
                            placeholder=""
                            className={`col-span-1 rounded border px-3 py-2 text-sm text-black focus:border-blue-500 focus:outline-none ${isCompleted
                                ? "border-gray-200 bg-gray-100"
                                : "border-gray-300 bg-gray-50"
                                }`}
                        />
                        <div></div>
                    </>
                ) : (
                    <>
                        <input
                            type="number"
                            value={weight}
                            onChange={(e) => handleUpdate("weight", e.target.value)}
                            disabled={isCompleted}
                            placeholder=""
                            className={`rounded border px-3 py-2 text-sm text-black focus:border-blue-500 focus:outline-none ${isCompleted
                                ? "border-gray-200 bg-gray-100"
                                : "border-gray-200 bg-gray-100"
                                }`}
                        />
                        <input
                            type="number"
                            value={reps}
                            onChange={(e) => handleUpdate("reps", e.target.value)}
                            disabled={isCompleted}
                            placeholder=""
                            className={`rounded border px-3 py-2 text-sm text-black focus:border-blue-500 focus:outline-none ${isCompleted
                                ? "border-gray-200 bg-gray-100"
                                : "border-gray-200 bg-gray-100"
                                }`}
                        />
                    </>
                )}
                {(isTemplate && totalSets > 1) || !isTemplate ? (
                    <button
                        onClick={() => {
                            if (isTemplate) {
                                onRemoveSet?.();
                            } else {
                                // Validate inputs before completing
                                if (isCardio) {
                                    if (!time) return;
                                } else {
                                    if (!weight || !reps) return;
                                }
                                handleComplete();
                            }
                        }}
                        disabled={!isTemplate && (isCardio ? !time : (!weight || !reps))}
                        className={`flex h-8 w-8 items-center justify-center rounded border transition-colors ${isTemplate
                            ? "border-gray-300 bg-gray-50 text-gray-400 hover:text-red-500"
                            : isCompleted
                                ? "border-green-500 bg-green-500"
                                : (!isTemplate && (isCardio ? !time : (!weight || !reps)))
                                    ? "border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed" // Disabled state
                                    : "border-gray-200 bg-gray-100"
                            }`}
                    >
                        {isTemplate ? (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                            </svg>
                        ) : (
                            <svg className={`h-5 w-5 ${isCompleted ? "text-white" : "text-gray-300"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        )}
                    </button>
                ) : (
                    <div className="h-8 w-8"></div> // Placeholder for the hidden button
                )}
            </div>
            {isCompleted && !isActiveRestTimer && (
                <div className="mb-2 text-center text-sm font-medium text-green-600">
                    {formatTime(setData?.targetRestTime || restTimeValue)}
                </div>
            )}
            {isActiveRestTimer && (
                restTimerSeconds > 0 ? (
                    <button
                        type="button"
                        onClick={onTimerClick}
                        className="mb-2 w-full rounded-lg bg-blue-500 px-4 py-3 text-center focus:outline-none"
                    >
                        <div className="text-lg font-semibold text-white">
                            {formatTime(restTimerSeconds)}
                        </div>
                    </button>
                ) : (
                    <div className="mb-2 text-center text-sm font-medium text-green-600">
                        {formatTime(setData?.targetRestTime || restTimeValue)}
                    </div>
                )
            )}
            {((!isCompleted && !isActiveRestTimer) || isTemplate) && (
                <div className="mb-2 mt-4 flex items-center justify-center">
                    <div className="h-px w-full bg-blue-100 opacity-50"></div>
                    <button
                        type="button"
                        onClick={isActiveRestTimer && restTimerSeconds > 0 ? undefined : () => onRestTimeClick?.(setNumber - 1)}
                        disabled={isActiveRestTimer && restTimerSeconds > 0}
                        className={`mx-4 text-xs font-semibold ${onRestTimeClick
                            ? (isActiveRestTimer && restTimerSeconds > 0 ? "text-gray-400 cursor-not-allowed" : "text-blue-500 hover:text-blue-600")
                            : "text-blue-400"
                            }`}
                    >
                        {formatTime(setData?.targetRestTime || restTimeValue)}
                    </button>
                    <div className="h-px w-full bg-blue-100 opacity-50"></div>
                </div>
            )}

            {isLastSet && (
                <button
                    onClick={isCompleted || isTemplate ? onAddSet : undefined}
                    disabled={!isCompleted && !isTemplate}
                    className={`w-full py-2 text-center text-sm font-bold uppercase tracking-[0.2em] transition-colors ${
                        !isCompleted && !isTemplate
                            ? "text-gray-300 cursor-not-allowed"
                            : "text-[#3BA9FF] hover:text-blue-600"
                    }`}
                >
                    ADD SET ({formatTime(restTimeValue)})
                </button>
            )}
        </div>
    );
}

function ExerciseCard({
    exercise,
    sets,
    onAddSet,
    onSetComplete,
    onSetUpdate,
    onRemoveSet,
    restTimerSeconds,
    activeRestTimerIndex = null,
    onRemoveExercise,
    restTime,
    onRestTimeClick,
    onTimerClick,
    isTemplate = false,
}) {
    const [showOptions, setShowOptions] = useState(false);

    return (
        <div className="mb-8">
            <div className="mb-2 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#3BA9FF]">
                    {exercise.name}
                </h3>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <button
                            onClick={() => setShowOptions(!showOptions)}
                            aria-label="Exercise options"
                            className="text-[#3BA9FF] hover:text-blue-600"
                        >
                            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM18 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </button>
                        {showOptions && (
                            <>
                                <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setShowOptions(false)}
                                />
                                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg bg-[#2C2C2E] py-1 shadow-xl ring-1 ring-black ring-opacity-5">
                                    <button
                                        onClick={() => {
                                            onRemoveExercise?.();
                                            setShowOptions(false);
                                        }}
                                        className="block w-full px-4 py-3 text-left text-sm font-semibold text-white hover:bg-white/10"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>


            <div className="mb-2 grid grid-cols-5 gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                <div className="text-left pl-1">SET</div>
                <div className="text-left">PREVIOUS</div>
                {exercise.group === "Cardio" ? (
                    <>
                        <div className="text-center">TIME</div>
                        <div></div>
                    </>
                ) : (
                    <>
                        <div className="text-center">(+KG)</div>
                        <div className="text-center">REPS</div>
                    </>
                )}
                <div className="flex justify-end"></div>
            </div>

            {sets.map((set, index) => {
                const previousSet = index > 0 ? sets[index - 1] : null;
                return (
                    <ExerciseSetRow
                        key={index}
                        setNumber={index + 1}
                        exercise={exercise}
                        onSetComplete={(data) => onSetComplete?.(exercise.name, index, data)}
                        onSetUpdate={(data) => onSetUpdate?.(exercise.name, index, data)}
                        onRemoveSet={() => onRemoveSet?.(exercise.name, index)}
                        onAddSet={() => onAddSet?.(exercise.name)}
                        isLastSet={index === sets.length - 1}
                        setData={set}
                        previousData={previousSet}
                        isActiveRestTimer={!isTemplate && activeRestTimerIndex === index}
                        restTimerSeconds={restTimerSeconds}
                        isTemplate={isTemplate}
                        totalSets={sets.length}
                        restTimeValue={restTime}
                        onRestTimeClick={(setIdx) => onRestTimeClick?.(setIdx)}
                        onTimerClick={onTimerClick}
                    />
                );
            })}
        </div>
    );
}

function TemplatePreviewView({ template, onClose, onStartWorkout }) {
    return (
        <div className="flex min-h-screen flex-col bg-white animate-slideInRight">
            <header className="flex items-center justify-between px-4 py-4">
                <button
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </button>
                <div className="w-9" />
            </header>

            <main className="flex-1 px-6 pt-2">
                <h1 className="text-4xl font-bold text-black">{template.name}</h1>

                <div className="mt-10 flex flex-col gap-6">
                    {template.exercises.map((ex, idx) => (
                        <div key={idx} className="flex items-start gap-4">
                            <div className="h-10 w-10 flex-shrink-0 rounded-lg bg-gray-100 p-1 flex items-center justify-center">
                                {/* Placeholder for exercise icon */}
                                <svg className="h-full w-full text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M19,15h-1v-4h1c0.55,0,1-0.45,1-1V6c0-0.55-0.45-1-1-1h-1V3c0-0.55-0.45-1-1-1s-1,0.45-1,1v2h-8V3c0-0.55-0.45-1-1-1s-1,0.45-1,1v2H5 C4.45,5,4,5.45,4,6v4c0,0.55,0.45,1,1,1h1v4H5c-0.55,0-1,0.45-1,1v4c0,0.55,0.45,1,1,1h1v2c0,0.55,0.45,1,1,1s1-0.45,1-1v-2h8v2 c0,0.55,0.45,1,1,1s1-0.45,1-1v-2h1c0.55,0,1-0.45,1-1v-4C20,15.45,19.55,15,19,15z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-gray-900">
                                    {ex.sets.length} × {ex.name}
                                </h3>
                                <p className="text-xs text-gray-500">{ex.group || "Exercise"}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </main>

            <footer className="px-5 pb-10 pt-4">
                <button
                    onClick={onStartWorkout}
                    className="w-full rounded-md bg-[#3BA9FF] py-4 text-sm font-bold uppercase tracking-wide text-white shadow-sm hover:bg-blue-400"
                >
                    Start Workout
                </button>
            </footer>
        </div>
    );
}

function ActiveWorkoutView({
    workout,
    elapsedSeconds,
    onBackToList,
    onAddExercise,
    selectedExercises = [],
    initialSets,
    onSetsChange,
    onRemoveExercise,
    onTabChange,
    onRename,
    onFinish,
    onMinimize,
    initialRestTimes,
    onRestTimeChange,
}) {
    const exerciseSets = initialSets || {};
    const exerciseRestTimes = initialRestTimes || {};

    const [editingRestTimer, setEditingRestTimer] = useState(null); // { name, seconds }

    const [restTimerSeconds, setRestTimerSeconds] = useState(120); // 2:00 in seconds
    const [activeRestTimer, setActiveRestTimer] = useState(null); // { exerciseName, setIndex }

    const title = workout?.name || "Morning Workout";
    const [isRestOverlayOpen, setIsRestOverlayOpen] = useState(false);
    const [isRestPaused, setIsRestPaused] = useState(false);
    const [showSummary, setShowSummary] = useState(false);
    const [summaryData, setSummaryData] = useState(null);

    // Rest timer countdown interval
    useEffect(() => {
        if (!activeRestTimer || isRestPaused) {
            return;
        }

        const interval = setInterval(() => {
            setRestTimerSeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [activeRestTimer, isRestPaused]);

    const handleAddSet = (exerciseName) => {
        onSetsChange((prev) => ({
            ...prev,
            [exerciseName]: [...(prev[exerciseName] || []), { completed: false }],
        }));
    };

    const handleSetUpdate = (exerciseName, setIndex, data) => {
        onSetsChange((prev) => {
            const newSets = [...(prev[exerciseName] || [])];
            newSets[setIndex] = { ...newSets[setIndex], ...data };
            return {
                ...prev,
                [exerciseName]: newSets,
            };
        });
    };

    const handleSetComplete = (exerciseName, setIndex, data) => {
        handleSetUpdate(exerciseName, setIndex, data);

        // Only trigger rest timer logic if the set is actually completed
        if (data.completed) {
            // Reset rest timer when a set is completed
            const customRest = data.targetRestTime || exerciseRestTimes[exerciseName] || 120;
            setRestTimerSeconds(customRest);
            setIsRestOverlayOpen(false);
            setIsRestPaused(false);
            setActiveRestTimer({ exerciseName, setIndex });

            // Snapshot the current target rest time into the set data
            // This ensures previous labels don't change if the exercise goal is edited later
            handleSetUpdate(exerciseName, setIndex, {
                ...data,
                targetRestTime: customRest
            });
        } else {
            // If the active timer set is unchecked, clear the timer
            if (activeRestTimer?.exerciseName === exerciseName && activeRestTimer?.setIndex === setIndex) {
                setActiveRestTimer(null);
            }
        }
    };

    const handleRemoveSet = (exerciseName, setIndex) => {
        onSetsChange((prev) => {
            const newSets = (prev[exerciseName] || []).filter((_, i) => i !== setIndex);
            return { ...prev, [exerciseName]: newSets };
        });
    };

    // Check if ALL sets are completed AND rest timer is at 0
    const allSets = selectedExercises.flatMap(ex => exerciseSets[ex.name] || []);
    const hasSets = allSets.length > 0;
    const allCompleted = hasSets && allSets.every((set) => set.completed);
    const canFinish = allCompleted && restTimerSeconds === 0;

    const [showOptions, setShowOptions] = useState(false);
    const [isEditingName, setIsEditingName] = useState(false);

    const handleFinish = async () => {
        if (!canFinish) {
            return;
        }

        const exercisesPayload = selectedExercises.map((ex) => ({
            name: ex.name,
            group: ex.group,
            sets: (exerciseSets[ex.name] || []).map((s) => ({
                weight: s.weight || "",
                reps: s.reps || "",
                time: s.time || "",
                completed: !!s.completed,
            })),
        }));

        const workoutData = {
            name: workout?.name || "Workout",
            durationSeconds: typeof elapsedSeconds === "number" ? elapsedSeconds : null,
            exercises: exercisesPayload,
            completedAt: new Date().toISOString(),
        };

        // Show summary screen
        setSummaryData(workoutData);
        setShowSummary(true);
    };

    useEffect(() => {
        const handler = () => {
            setIsRestOverlayOpen(true);
        };
        if (typeof window !== "undefined") {
            window.addEventListener("open-rest-overlay", handler);
        }
        return () => {
            if (typeof window !== "undefined") {
                window.removeEventListener("open-rest-overlay", handler);
            }
        };
    }, []);

    const adjustRestTimer = (delta) => {
        setRestTimerSeconds((prev) => Math.max(prev + delta, 0));
    };

    const handleSummaryClose = () => {
        // Save workout to backend (non-blocking)
        if (summaryData) {
            onFinish?.(summaryData);
        }
        // Close summary and return to workout list
        setShowSummary(false);
        setSummaryData(null);
        onBackToList();
    };

    const handleSummaryShare = () => {
        // Placeholder for share functionality
        alert("Share functionality coming soon!");
    };

    // If showing summary, render that instead
    if (showSummary && summaryData) {
        return (
            <WorkoutSummaryView
                workoutData={summaryData}
                onClose={handleSummaryClose}
                onShare={handleSummaryShare}
            />
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-white animate-slideInRight">
            <header className="relative flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-4">
                    <button
                        aria-label="Minimize"
                        onClick={onMinimize}
                        className="flex h-9 w-9 items-center justify-center text-gray-900"
                    >
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                </div>
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
                    {formatTime(elapsedSeconds)}
                </div>
                <button
                    className={`text-sm font-bold tracking-tight ${canFinish
                        ? "text-[#3BA9FF] cursor-pointer"
                        : "text-gray-300 cursor-not-allowed"
                        }`}
                    onClick={canFinish ? handleFinish : undefined}
                    disabled={!canFinish}
                >
                    FINISH
                </button>
            </header>

            <main className="flex flex-1 flex-col overflow-y-auto px-5 pt-4 pb-16">
                <section className="mb-4">
                    <div className="flex items-center gap-2">
                        <h1
                            onClick={() => setIsEditingName(true)}
                            className="text-2xl font-bold text-black cursor-pointer hover:text-blue-500 flex items-center gap-2 group"
                            title="Click to edit name"
                        >
                            {title}
                            <svg className="h-4 w-4 text-gray-400 group-hover:text-blue-500 opacity-60 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                        </h1>
                    </div>
                    <div className="mt-1 text-sm text-gray-500">{formatTime(elapsedSeconds)}</div>
                </section>

                {selectedExercises.length > 0 ? (
                    <section className="flex-1">
                        {selectedExercises.map((exercise) => (
                            <ExerciseCard
                                key={exercise.name}
                                exercise={exercise}
                                sets={exerciseSets[exercise.name] || [{ completed: false }]}
                                onAddSet={() => handleAddSet(exercise.name)}
                                onSetComplete={handleSetComplete}
                                onSetUpdate={handleSetUpdate}
                                onRemoveSet={handleRemoveSet}
                                onRemoveExercise={() => onRemoveExercise?.(exercise.name)}
                                restTimerSeconds={restTimerSeconds}
                                activeRestTimerIndex={activeRestTimer?.exerciseName === exercise.name ? activeRestTimer.setIndex : null}
                                restTime={exerciseRestTimes[exercise.name] || 120}
                                onRestTimeClick={(setIndex) => {
                                    if (activeRestTimer?.exerciseName === exercise.name && restTimerSeconds > 0) return;
                                    const currentSetRest = exerciseSets[exercise.name]?.[setIndex]?.targetRestTime;
                                    const defaultRest = exerciseRestTimes[exercise.name] || 120;
                                    setEditingRestTimer({
                                        name: exercise.name,
                                        seconds: currentSetRest || defaultRest,
                                        setIndex
                                    });
                                }}
                                onTimerClick={() => setIsRestOverlayOpen(true)}
                            />
                        ))}
                        <button
                            className="mt-4 w-full py-4 text-center text-sm font-bold uppercase tracking-widest text-[#3BA9FF] transition-colors hover:text-blue-600"
                            onClick={onAddExercise}
                        >
                            ADD EXERCISE
                        </button>
                        <button
                            className="mt-4 w-full py-4 text-center text-sm font-bold uppercase tracking-widest text-[#FF453A] transition-colors hover:text-red-600"
                            onClick={onBackToList}
                        >
                            CANCEL WORKOUT
                        </button>
                    </section>
                ) : (
                    <section className="flex flex-1 flex-col items-center justify-start gap-6 pt-12 text-sm font-semibold tracking-wide">
                        <button
                            className="text-[#3BA9FF] text-sm font-bold uppercase tracking-widest"
                            onClick={onAddExercise}
                        >
                            ADD EXERCISE
                        </button>
                        <button
                            className="text-[#FF453A] text-sm font-bold uppercase tracking-widest"
                            onClick={onBackToList}
                        >
                            CANCEL WORKOUT
                        </button>
                    </section>
                )}

            </main>

            {isRestOverlayOpen && (
                <div className="fixed bottom-0 left-0 right-0 bg-bottom-bar px-6 pb-8 pt-6 text-white">
                    <div className="mx-auto flex max-w-5xl items-start justify-between gap-6">
                        <div className="flex flex-1 flex-col items-center">
                            <div className="mb-6 text-lg font-semibold">
                                {formatTime(restTimerSeconds)}
                            </div>
                            <div className="mb-8 text-xl font-semibold">Pause</div>
                            <div className="flex items-center gap-6">
                                <button
                                    type="button"
                                    onClick={() => adjustRestTimer(-10)}
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-400 text-2xl"
                                >
                                    −
                                </button>
                                <button
                                    type="button"
                                    onClick={() => adjustRestTimer(10)}
                                    className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-400 text-2xl"
                                >
                                    +
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col items-end gap-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsRestOverlayOpen(false);
                                }}
                                className="flex h-10 w-10 items-center justify-center rounded bg-gray-700"
                            >
                                ⌨
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsRestPaused((prev) => !prev);
                                }}
                                className="rounded bg-gray-700 px-4 py-2 text-sm font-semibold"
                            >
                                {isRestPaused ? "RESUME" : "PAUSE"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const customRest = exerciseRestTimes[activeRestTimer?.exerciseName] || 120;
                                    setRestTimerSeconds(customRest);
                                    setIsRestPaused(false);
                                }}
                                className="rounded bg-gray-700 px-4 py-2 text-sm font-semibold"
                            >
                                RESET
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setRestTimerSeconds(0);
                                    setIsRestPaused(false);
                                    setIsRestOverlayOpen(false);
                                }}
                                className="rounded bg-primary px-4 py-2 text-sm font-semibold"
                            >
                                SKIP
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isEditingName && (
                <EditTemplateNameModal
                    name={title}
                    onClose={() => setIsEditingName(false)}
                    onSave={(newName) => {
                        onRename?.(newName);
                        setIsEditingName(false);
                    }}
                />
            )}


            {editingRestTimer && (
                <EditRestTimerModal
                    currentSeconds={editingRestTimer.seconds}
                    onClose={() => setEditingRestTimer(null)}
                    onSave={(newSeconds) => {
                        if (editingRestTimer.setIndex !== undefined) {
                            handleSetUpdate(editingRestTimer.name, editingRestTimer.setIndex, { targetRestTime: newSeconds });
                        } else {
                            onRestTimeChange((prev) => ({ ...prev, [editingRestTimer.name]: newSeconds }));
                        }
                        setEditingRestTimer(null);
                    }}
                />
            )}
        </div>
    );
}

function EditTemplateNameModal({ name, onClose, onSave }) {
    const [value, setValue] = useState(name);

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50 px-4 animate-fadeIn">
            <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl animate-slideUp">
                <h2 className="mb-4 text-lg font-bold text-gray-900">Edit workout name</h2>
                <input
                    autoFocus
                    type="text"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="mb-6 w-full rounded-md border border-gray-300 px-3 py-2 text-black focus:border-blue-500 focus:outline-none"
                />
                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => onSave(value)}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
}

function EditRestTimerModal({ currentSeconds, onClose, onSave }) {
    const [value, setValue] = useState(currentSeconds);
    const presets = [30, 60, 90, 120, 150, 180, 240, 300];

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black bg-opacity-50 px-4 animate-fadeIn">
            <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl animate-slideUp">
                <h2 className="mb-4 text-lg font-bold text-gray-900">Edit rest timer</h2>
                <div className="mb-6 grid grid-cols-4 gap-2">
                    {presets.map((s) => (
                        <button
                            key={s}
                            onClick={() => setValue(s)}
                            className={`rounded-md border py-2 text-sm font-medium transition-colors ${value === s
                                ? "border-blue-500 bg-blue-50 text-blue-600"
                                : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300"
                                }`}
                        >
                            {formatTime(s)}
                        </button>
                    ))}
                </div>
                <div className="mb-6">
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Custom (seconds)
                    </label>
                    <input
                        type="number"
                        value={value}
                        onChange={(e) => setValue(Number(e.target.value))}
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-black focus:border-blue-500 focus:outline-none"
                    />
                </div>
                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => onSave(value)}
                        className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
}

function NewTemplateView({
    template,
    onClose,
    onSave,
    onAddExercise,
    onUpdateSet,
    onAddSet,
    onRemoveSet,
    onMenuClick,
    showMenu,
    onCloseMenu,
    onEditName,
    onRemoveExercise,
    isEditingName,
    onCancelEditName,
    onSaveEditName,
    onUpdateRestTime,
    isEditing = false,
}) {
    const [editingRestTimer, setEditingRestTimer] = useState(null); // { name, seconds }

    const isValid = template.exercises.length > 0;

    return (
        <div className="flex min-h-screen flex-col bg-white animate-slideInRight">
            <header className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-sm text-black">
                <button
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <span className="font-semibold">{isEditing ? "Edit workout template" : "New workout template"}</span>
                <button
                    type="button"
                    onClick={onSave}
                    disabled={!isValid}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${isValid ? "text-gray-700 hover:bg-gray-100" : "text-gray-300 cursor-not-allowed opacity-50"
                        }`}
                >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </button>
            </header>

            <main className="flex-1 px-5 pt-8 text-black pb-28 overflow-y-auto">
                <div className="mb-6 flex items-center gap-2">
                    <h1
                        onClick={onEditName}
                        className="text-2xl font-bold cursor-pointer hover:text-blue-500 flex items-center gap-2 group"
                        title="Click to edit name"
                    >
                        {template.name}
                        <svg className="h-4 w-4 text-gray-400 group-hover:text-blue-500 opacity-60 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                    </h1>
                </div>

                <div className="space-y-8">
                    {template.exercises.length === 0 ? (
                        <div className="flex h-32 items-center justify-center text-sm text-gray-400">
                            No exercises added yet
                        </div>
                    ) : (
                        template.exercises.map((ex, idx) => (
                            <ExerciseCard
                                key={idx}
                                exercise={ex}
                                sets={ex.sets}
                                onAddSet={() => onAddSet(ex.name)}
                                onSetUpdate={(exerciseName, setIndex, data) => onUpdateSet(exerciseName, setIndex, data)}
                                onRemoveSet={(exerciseName, setIndex) => onRemoveSet(exerciseName, setIndex)}
                                onRemoveExercise={() => onRemoveExercise(ex.name)}
                                restTime={ex.restTime || 120}
                                onRestTimeClick={(setIndex) => {
                                    const currentSetRest = ex.sets[setIndex]?.targetRestTime;
                                    setEditingRestTimer({
                                        name: ex.name,
                                        seconds: currentSetRest || ex.restTime || 120,
                                        setIndex
                                    });
                                }}
                                isTemplate={true}
                            />
                        ))
                    )}
                </div>

                <div className="mt-8 flex justify-center">
                    <button
                        onClick={onAddExercise}
                        className="text-sm font-bold uppercase tracking-wide text-blue-500 hover:text-blue-600"
                    >
                        ADD EXERCISE
                    </button>
                </div>
            </main>

            {isEditingName && (
                <EditTemplateNameModal
                    name={template.name}
                    onClose={onCancelEditName}
                    onSave={onSaveEditName}
                />
            )}

            {editingRestTimer && (
                <EditRestTimerModal
                    currentSeconds={editingRestTimer.seconds}
                    onClose={() => setEditingRestTimer(null)}
                    onSave={(newSeconds) => {
                        if (editingRestTimer.setIndex !== undefined) {
                            onUpdateSet(editingRestTimer.name, editingRestTimer.setIndex, { targetRestTime: newSeconds });
                        } else {
                            onUpdateRestTime(editingRestTimer.name, newSeconds);
                        }
                        setEditingRestTimer(null);
                    }}
                />
            )}
        </div>
    );
}

function AllExercisesView({ onTabChange }) {
    const allExercises = [
        { name: "Ab Wheel", group: "Core", avatarType: "image" },
        { name: "Aerobics", group: "Cardio", avatarType: "letter", letter: "A" },
        { name: "Arnold Press (Dumbbell)", group: "Shoulders", avatarType: "image" },
        { name: "Around the World", group: "Chest", avatarType: "image" },
        { name: "Back Extension", group: "Back", avatarType: "image" },
        { name: "Barbell Bench Press", group: "Chest", avatarType: "image" },
        { name: "Barbell Curl", group: "Biceps", avatarType: "image" },
        { name: "Bent Over Row", group: "Back", avatarType: "image" },
        { name: "Box Jump", group: "Plyometrics", avatarType: "image" },
        { name: "Bulgarian Split Squat", group: "Legs", avatarType: "image" },
        { name: "Cable Fly", group: "Chest", avatarType: "image" },
        { name: "Cable Row", group: "Back", avatarType: "image" },
        { name: "Calf Raise", group: "Calves", avatarType: "image" },
        { name: "Chest Fly Machine", group: "Chest", avatarType: "image" },
        { name: "Chin Up", group: "Back", avatarType: "image" },
        { name: "Crunch", group: "Abs", avatarType: "image" },
        { name: "Deadlift", group: "Back", avatarType: "image" },
        { name: "Dips", group: "Triceps", avatarType: "image" },
        { name: "Dumbbell Fly", group: "Chest", avatarType: "image" },
        { name: "Dumbbell Press", group: "Shoulders", avatarType: "image" },
        { name: "Front Raise", group: "Shoulders", avatarType: "image" },
        { name: "Good Morning", group: "Back", avatarType: "image" },
        { name: "Hammer Curl", group: "Biceps", avatarType: "image" },
        { name: "Hip Thrust", group: "Glutes", avatarType: "image" },
        { name: "Incline Bench Press", group: "Chest", avatarType: "image" },
        { name: "Jump Rope", group: "Cardio", avatarType: "image" },
        { name: "Lateral Raise", group: "Shoulders", avatarType: "image" },
        { name: "Leg Curl", group: "Hamstrings", avatarType: "image" },
        { name: "Leg Press", group: "Legs", avatarType: "image" },
        { name: "Lunges", group: "Legs", avatarType: "image" },
        { name: "Overhead Press", group: "Shoulders", avatarType: "image" },
        { name: "Pull Up", group: "Back", avatarType: "image" },
        { name: "Push Up", group: "Chest", avatarType: "image" },
        { name: "Romanian Deadlift", group: "Hamstrings", avatarType: "image" },
        { name: "Shoulder Press", group: "Shoulders", avatarType: "image" },
        { name: "Squat", group: "Legs", avatarType: "image" },
        { name: "Tricep Extension", group: "Triceps", avatarType: "image" },
        { name: "Tricep Pushdown", group: "Triceps", avatarType: "image" },
        { name: "Upright Row", group: "Shoulders", avatarType: "image" },
    ];

    // Organisera övningar efter första bokstaven
    const exercisesByLetter = allExercises.reduce((acc, ex) => {
        const firstLetter = ex.name[0].toUpperCase();
        if (!acc[firstLetter]) {
            acc[firstLetter] = [];
        }
        acc[firstLetter].push(ex);
        return acc;
    }, {});

    return (
        <div className="flex min-h-screen flex-col bg-white pb-16 animate-fadeIn">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6">
                <h1 className="text-4xl font-semibold tracking-tight text-black">Exercises</h1>
                <div className="flex items-center gap-5 text-gray-700">
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-8 overflow-y-auto pb-28">
                {Object.keys(exercisesByLetter)
                    .sort()
                    .map((letter) => (
                        <div key={letter} className="mb-6">
                            <p className="mb-4 text-lg font-semibold text-black">{letter}</p>
                            <ul className="space-y-1">
                                {exercisesByLetter[letter].map((ex) => (
                                    <li
                                        key={ex.name}
                                        className="flex items-center gap-4 rounded-lg px-3 py-2.5 hover:bg-gray-50"
                                    >
                                        <div className="flex-1">
                                            <p className="text-sm font-semibold text-black">{ex.name}</p>
                                            <p className="text-xs text-gray-500">{ex.group}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
            </main>

            <BottomNav activeTab="exercises" onChange={onTabChange} />
        </div>
    );
}

function HistoryView({ workouts, onTabChange }) {
    // Group workouts by month
    const groupedWorkouts = workouts.reduce((acc, workout) => {
        if (!workout.completedAt) return acc;
        const date = new Date(workout.completedAt);
        const monthYear = date.toLocaleString("default", { month: "long" }); // Just month name for now based on image "January"
        // Ideally should include year if spanning multiple years, but following image style "January"
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(workout);
        return acc;
    }, {});

    const months = Object.keys(groupedWorkouts).sort((a, b) => {
        // Sort by most recent workout in the group
        const dateA = new Date(groupedWorkouts[a][0].completedAt);
        const dateB = new Date(groupedWorkouts[b][0].completedAt);
        return dateB - dateA;
    });

    return (
        <div className="flex min-h-screen flex-col bg-white pb-16 animate-fadeIn">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6">
                <h1 className="text-4xl font-semibold tracking-tight text-black">History</h1>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-8 overflow-y-auto pb-28">
                {workouts.length === 0 ? (
                    <div className="rounded-md border border-gray-200 bg-gray-50 p-6 text-sm text-gray-600">
                        No completed workouts yet.
                    </div>
                ) : (
                    months.map((month) => (
                        <div key={month} className="mb-8">
                            <div className="mb-4 flex items-baseline justify-between">
                                <h2 className="text-xl font-semibold text-gray-900">{month}</h2>
                                <span className="text-xs text-gray-500">{groupedWorkouts[month].length} workouts</span>
                            </div>
                            <div className="flex flex-col gap-4">
                                {groupedWorkouts[month]
                                    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
                                    .map((workout) => (
                                        <HistoryWorkoutCard key={workout.id || workout.completedAt} workout={workout} />
                                    ))}
                            </div>
                        </div>
                    ))
                )}
            </main>

            <BottomNav activeTab="history" onChange={onTabChange} />
        </div>
    );
}

function HistoryWorkoutCard({ workout }) {
    const completedAt = workout.completedAt ? new Date(workout.completedAt) : new Date();

    // Format date: "Tuesday, January 27, 2026, 11:04 AM"
    const dateString = completedAt.toLocaleString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });

    // Process exercises to get summary stats
    const exerciseSummary = workout.exercises?.map(ex => {
        const completedSets = ex.sets?.filter(s => s.completed) || [];
        if (completedSets.length === 0) return null;

        let bestSet = null;
        const isCardio = ex.group === "Cardio";

        if (isCardio) {
            bestSet = completedSets[0]?.time || "";
        } else {
            completedSets.forEach(set => {
                const weight = parseFloat(set.weight) || 0;
                const reps = parseFloat(set.reps) || 0;
                // Simple 1RM estimate or just max weight * reps volume for sorting
                // For display we want "+[Weight] kg x [Reps]"
                if (!bestSet || (weight * reps) > (parseFloat(bestSet.weight || 0) * parseFloat(bestSet.reps || 0))) {
                    bestSet = { weight: set.weight, reps: set.reps };
                }
            });
        }

        return {
            name: ex.name,
            setCount: completedSets.length,
            bestSet,
            isCardio
        };
    }).filter(Boolean) || [];

    const totalWeight = workout.exercises?.reduce((acc, ex) => {
        const completedSets = ex.sets?.filter(s => s.completed) || [];
        return acc + completedSets.reduce((setAcc, set) => {
            const weight = parseFloat(set.weight) || 0;
            const reps = parseFloat(set.reps) || 0;
            return setAcc + (weight * reps);
        }, 0);
    }, 0) || 0;

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h3 className="text-base font-bold text-gray-900">{workout.name || "Workout"}</h3>
                <p className="text-xs text-gray-500">{dateString}</p>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-4">
                {/* Sets Column */}
                <div>
                    <h4 className="mb-2 text-xs font-semibold text-gray-900">Sets</h4>
                    <div className="space-y-1">
                        {exerciseSummary.map((ex, idx) => (
                            <div key={idx} className="text-xs text-gray-600">
                                {ex.setCount} × {ex.name}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Best Set Column */}
                <div>
                    <h4 className="mb-2 text-xs font-semibold text-gray-900">Best set</h4>
                    <div className="space-y-1">
                        {exerciseSummary.map((ex, idx) => (
                            <div key={idx} className="text-xs text-gray-600">
                                {ex.isCardio ? (
                                    ex.bestSet
                                ) : (
                                    ex.bestSet ? `+${ex.bestSet.weight} kg × ${ex.bestSet.reps}` : "—"
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Footer Stats */}
            <div className="flex items-center gap-6 border-t border-gray-100 pt-3 text-xs text-gray-600">
                <div className="flex items-center gap-1.5">
                    <svg className="h-4 w-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                    </svg>
                    <span className="font-medium">{formatDuration(workout.durationSeconds)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <svg className="h-4 w-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                        <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                        <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                    </svg>
                    <span className="font-medium">{Math.round(totalWeight)} kg</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <svg className="h-4 w-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="font-medium">3 PRs</span>
                </div>
            </div>
        </div>
    );
}

function ProgressView({ workouts, onTabChange }) {
    const [selectedExercise, setSelectedExercise] = useState("");
    const [metric, setMetric] = useState("volume"); // "volume" | "maxWeight"
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [hoveredPoint, setHoveredPoint] = useState(null);
    const [useDemoData, setUseDemoData] = useState(false);

    // Get list of unique completed exercises that have actual data
    const loggedExercises = useMemo(() => {
        const names = new Set();
        workouts.forEach(w => {
            w.exercises?.forEach(ex => {
                if (ex.sets?.some(s => s.completed)) {
                    names.add(ex.name);
                }
            });
        });
        return Array.from(names).sort();
    }, [workouts]);

    // Automatically select the first exercise in the list if none is selected
    useEffect(() => {
        if (!selectedExercise && loggedExercises.length > 0) {
            setSelectedExercise(loggedExercises[0]);
        }
    }, [loggedExercises, selectedExercise]);

    // Demo data for Bench Press to showcase when there isn't enough history
    const demoData = [
        { date: "2026-05-01", maxWeight: 60, volume: 1800, reps: 30, displayDate: "May 1" },
        { date: "2026-05-04", maxWeight: 62.5, volume: 1875, reps: 30, displayDate: "May 4" },
        { date: "2026-05-08", maxWeight: 65, volume: 1950, reps: 30, displayDate: "May 8" },
        { date: "2026-05-11", maxWeight: 65, volume: 2080, reps: 32, displayDate: "May 11" },
        { date: "2026-05-15", maxWeight: 67.5, volume: 2160, reps: 32, displayDate: "May 15" },
        { date: "2026-05-18", maxWeight: 70, volume: 2240, reps: 32, displayDate: "May 18" },
    ];

    // Compute progress history points for the selected exercise
    const historyPoints = useMemo(() => {
        if (useDemoData || !selectedExercise) {
            return demoData;
        }

        // Gather points chronologically from real workouts
        const points = [];
        const sortedWorkouts = [...workouts].sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));

        sortedWorkouts.forEach(w => {
            if (!w.completedAt) return;
            const matchEx = w.exercises?.find(ex => ex.name === selectedExercise);
            if (!matchEx) return;

            const completedSets = matchEx.sets?.filter(s => s.completed) || [];
            if (completedSets.length === 0) return;

            const maxWeight = Math.max(...completedSets.map(s => parseFloat(s.weight) || 0));
            const volume = completedSets.reduce((sum, s) => sum + (parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0), 0);
            const reps = completedSets.reduce((sum, s) => sum + (parseFloat(s.reps) || 0), 0);

            const d = new Date(w.completedAt);
            const displayDate = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

            points.push({
                date: w.completedAt,
                displayDate,
                maxWeight,
                volume,
                reps
            });
        });

        return points;
    }, [workouts, selectedExercise, useDemoData]);

    // Force demo data if the user has less than 2 data points for their selected exercise, to make it beautiful
    const hasEnoughData = historyPoints.length >= 2;
    const activeDataPoints = useMemo(() => {
        if (!hasEnoughData && loggedExercises.length === 0) {
            return demoData;
        }
        return historyPoints;
    }, [historyPoints, hasEnoughData, loggedExercises]);

    // Comparison stats between the last two sessions
    const comparison = useMemo(() => {
        if (activeDataPoints.length < 2) return null;
        const current = activeDataPoints[activeDataPoints.length - 1];
        const previous = activeDataPoints[activeDataPoints.length - 2];

        const curVal = metric === "volume" ? current.volume : current.maxWeight;
        const prevVal = metric === "volume" ? previous.volume : previous.maxWeight;

        const diff = curVal - prevVal;
        const percent = prevVal > 0 ? (diff / prevVal) * 100 : 0;

        return {
            diff: Math.round(diff * 10) / 10,
            percent: Math.round(percent * 10) / 10,
            increased: diff > 0,
            decreased: diff < 0,
            same: diff === 0
        };
    }, [activeDataPoints, metric]);

    // Responsive line graph SVG layout variables
    const width = 500;
    const height = 240;
    const padding = { top: 35, right: 30, bottom: 40, left: 60 };

    const svgLines = useMemo(() => {
        if (activeDataPoints.length === 0) return null;

        const values = activeDataPoints.map(p => metric === "volume" ? p.volume : p.maxWeight);
        const maxVal = Math.max(...values, 10);
        const minVal = Math.min(...values, 0);
        
        // Add padding to bounds so line isn't touching borders
        const range = maxVal - minVal;
        const padMax = maxVal + (range * 0.1 || 5);
        const padMin = Math.max(0, minVal - (range * 0.1 || 5));

        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;

        // Map values to coordinates
        const coords = activeDataPoints.map((p, idx) => {
            const val = metric === "volume" ? p.volume : p.maxWeight;
            const x = padding.left + (idx * (chartWidth / Math.max(activeDataPoints.length - 1, 1)));
            const y = padding.top + chartHeight - ((val - padMin) / Math.max(padMax - padMin, 1)) * chartHeight;
            return { x, y, point: p, index: idx };
        });

        // Path string
        let pathD = "";
        let areaD = "";
        
        if (coords.length > 0) {
            pathD = `M ${coords[0].x} ${coords[0].y}`;
            areaD = `M ${coords[0].x} ${padding.top + chartHeight}`;
            
            // Draw standard line connecting points
            coords.forEach((c, idx) => {
                if (idx > 0) {
                    pathD += ` L ${c.x} ${c.y}`;
                }
                areaD += ` L ${c.x} ${c.y}`;
            });

            // Close the area path
            areaD += ` L ${coords[coords.length - 1].x} ${padding.top + chartHeight} Z`;
        }

        // Horizontal gridlines (draw 3 lines)
        const gridlines = [];
        for (let i = 0; i <= 3; i++) {
            const ratio = i / 3;
            const val = padMin + ratio * (padMax - padMin);
            const y = padding.top + chartHeight - ratio * chartHeight;
            gridlines.push({ y, value: Math.round(val) });
        }

        return { coords, pathD, areaD, gridlines, padMin, padMax, chartWidth, chartHeight };
    }, [activeDataPoints, metric]);

    return (
        <div className="flex min-h-screen flex-col bg-white pb-16 animate-fadeIn">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6">
                <h1 className="text-4xl font-semibold tracking-tight text-black">Progress</h1>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-6 overflow-y-auto pb-28">
                {/* Exercise dropdown selector */}
                <div className="relative mb-6">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        Choose Exercise
                    </label>
                    {loggedExercises.length === 0 && !useDemoData ? (
                        <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
                            <p className="text-sm text-gray-600 font-medium mb-3">No active workout data logged yet.</p>
                            <button
                                onClick={() => setUseDemoData(true)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition-colors"
                            >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                Try Demo Mode
                            </button>
                        </div>
                    ) : (
                        <>
                            <button
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-900 shadow-sm hover:bg-gray-50 focus:outline-none"
                            >
                                <span>{useDemoData ? "Bench Press (Demo)" : (selectedExercise || "Select an exercise")}</span>
                                <svg className={`h-5 w-5 text-gray-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {isDropdownOpen && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)} />
                                    <div className="absolute left-0 right-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-xl bg-white shadow-xl ring-1 ring-black ring-opacity-5">
                                        {/* Demo Toggle option */}
                                        <button
                                            onClick={() => {
                                                setUseDemoData(true);
                                                setIsDropdownOpen(false);
                                            }}
                                            className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-bold text-blue-600 hover:bg-blue-50 border-b border-gray-100"
                                        >
                                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                            </svg>
                                            Bench Press (Demo Mode)
                                        </button>
                                        
                                        {loggedExercises.map((name) => (
                                            <button
                                                key={name}
                                                onClick={() => {
                                                    setSelectedExercise(name);
                                                    setUseDemoData(false);
                                                    setIsDropdownOpen(false);
                                                }}
                                                className={`block w-full px-4 py-3 text-left text-sm font-semibold hover:bg-gray-50 ${
                                                    selectedExercise === name && !useDemoData ? "bg-blue-50 text-blue-600" : "text-gray-700"
                                                }`}
                                            >
                                                {name}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>

                {/* Main Graph Card */}
                {(loggedExercises.length > 0 || useDemoData) && (
                    <div className="flex flex-col gap-6">
                        {/* Demo Mode Notification Badge */}
                        {useDemoData && (
                            <div className="flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700 border border-blue-100">
                                <span className="flex items-center gap-1.5">
                                    <svg className="h-4 w-4 text-blue-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    Viewing Demo Progression data
                                </span>
                                {loggedExercises.length > 0 && (
                                    <button
                                        onClick={() => {
                                            setUseDemoData(false);
                                            setSelectedExercise(loggedExercises[0]);
                                        }}
                                        className="text-blue-600 underline font-bold hover:text-blue-800"
                                    >
                                        Switch to my data
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Real but insufficient data warning */}
                        {!useDemoData && !hasEnoughData && selectedExercise && (
                            <div className="rounded-xl bg-amber-50 p-4 border border-amber-100 text-xs text-amber-800">
                                <p className="font-semibold mb-1">More data needed!</p>
                                <p className="mb-2">Log this exercise in at least 2 workouts to calculate comparisons and draw progress charts.</p>
                                <button
                                    onClick={() => setUseDemoData(true)}
                                    className="font-bold underline text-amber-900 hover:text-amber-950"
                                >
                                    Show Demo Data instead
                                </button>
                            </div>
                        )}

                        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                            {/* Segmented control toggle (Weight vs Volume) */}
                            <div className="mb-6 flex justify-between items-center">
                                <span className="text-sm font-bold text-gray-900">
                                    {metric === "volume" ? "Total Volume Lifted" : "Max Weight"}
                                </span>
                                <div className="flex rounded-lg bg-gray-100 p-0.5">
                                    <button
                                        onClick={() => setMetric("volume")}
                                        className={`rounded-md px-3 py-1 text-xs font-bold transition-all ${
                                            metric === "volume" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
                                        }`}
                                    >
                                        Volume
                                    </button>
                                    <button
                                        onClick={() => setMetric("maxWeight")}
                                        className={`rounded-md px-3 py-1 text-xs font-bold transition-all ${
                                            metric === "maxWeight" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
                                        }`}
                                    >
                                        Max Weight
                                    </button>
                                </div>
                            </div>

                            {/* Line Chart SVG representation */}
                            {svgLines && (
                                <div className="relative w-full overflow-hidden">
                                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
                                        <defs>
                                            {/* Linear Gradient under the line chart */}
                                            <linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#3BA9FF" stopOpacity="0.25" />
                                                <stop offset="100%" stopColor="#3BA9FF" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>

                                        {/* Gridlines with axis numbers */}
                                        {svgLines.gridlines.map((line, idx) => (
                                            <g key={idx}>
                                                <line
                                                    x1={padding.left}
                                                    y1={line.y}
                                                    x2={width - padding.right}
                                                    y2={line.y}
                                                    stroke="#E5E7EB"
                                                    strokeWidth={1}
                                                    strokeDasharray="4 4"
                                                />
                                                <text
                                                    x={padding.left - 10}
                                                    y={line.y + 4}
                                                    textAnchor="end"
                                                    className="fill-gray-400 text-[10px] font-medium"
                                                >
                                                    {line.value} {metric === "maxWeight" ? "kg" : ""}
                                                </text>
                                            </g>
                                        ))}

                                        {/* Filled area below the path */}
                                        {svgLines.areaD && (
                                            <path d={svgLines.areaD} fill="url(#gradient-area)" />
                                        )}

                                        {/* Glowing line path */}
                                        {svgLines.pathD && (
                                            <path
                                                d={svgLines.pathD}
                                                fill="none"
                                                stroke="#3BA9FF"
                                                strokeWidth={3}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        )}

                                        {/* X axis labels (Dates) */}
                                        {svgLines.coords.map((c, idx) => (
                                            <text
                                                key={idx}
                                                x={c.x}
                                                y={height - 15}
                                                textAnchor="middle"
                                                className="fill-gray-400 text-[9px] font-semibold"
                                            >
                                                {c.point.displayDate}
                                            </text>
                                        ))}

                                        {/* SVG Interactive Dots */}
                                        {svgLines.coords.map((c, idx) => {
                                            const val = metric === "volume" ? c.point.volume : c.point.maxWeight;
                                            const isSelected = hoveredPoint?.index === idx;

                                            return (
                                                <g
                                                    key={idx}
                                                    className="cursor-pointer"
                                                    onMouseEnter={() => setHoveredPoint(c)}
                                                    onClick={() => setHoveredPoint(c)}
                                                >
                                                    {/* Invisible larger hover trigger area */}
                                                    <circle
                                                        cx={c.x}
                                                        cy={c.y}
                                                        r={12}
                                                        fill="transparent"
                                                    />
                                                    {/* Outer ring dot for selected state */}
                                                    {isSelected && (
                                                        <circle
                                                            cx={c.x}
                                                            cy={c.y}
                                                            r={7}
                                                            fill="#3BA9FF"
                                                            fillOpacity="0.3"
                                                        />
                                                    )}
                                                    {/* Inner glowing dot */}
                                                    <circle
                                                        cx={c.x}
                                                        cy={c.y}
                                                        r={isSelected ? 4.5 : 3.5}
                                                        fill={isSelected ? "#3BA9FF" : "#FFFFFF"}
                                                        stroke="#3BA9FF"
                                                        strokeWidth={2}
                                                        className="transition-all duration-150"
                                                    />
                                                </g>
                                            );
                                        })}
                                    </svg>
                                </div>
                            )}

                            {/* Comparison explanation box */}
                            {comparison && (
                                <div className="mt-6 border-t border-gray-100 pt-4 flex flex-col gap-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-gray-500">Compared to previous session:</span>
                                        {comparison.increased && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700 border border-green-100">
                                                ↑ Lifted More ({comparison.percent}%)
                                            </span>
                                        )}
                                        {comparison.decreased && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 border border-red-100">
                                                ↓ Lifted Less ({comparison.percent}%)
                                            </span>
                                        )}
                                        {comparison.same && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700 border border-gray-200">
                                                → Same Weight
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-600 leading-relaxed">
                                        {comparison.increased && (
                                            `Excellent progress! You lifted ${comparison.diff} ${
                                                metric === "volume" ? "kg total volume" : "kg max weight"
                                            } more than your previous session, scoring a strong increase of ${comparison.percent}%. Keep up the progressive overload!`
                                        )}
                                        {comparison.decreased && (
                                            `You lifted ${Math.abs(comparison.diff)} ${
                                                metric === "volume" ? "kg total volume" : "kg max weight"
                                            } less than your previous workout, resulting in a decrease of ${Math.abs(comparison.percent)}%. Ensure you focus on rest and recovery before your next heavy lift.`
                                        )}
                                        {comparison.same && (
                                            `Your lift was completely identical to your previous session. Try adding one extra repetition or a fraction of weight to break the plateau next time!`
                                        )}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Point Details Tooltip Card */}
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Session Details</h3>
                            {hoveredPoint ? (
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <p className="text-[10px] font-semibold text-gray-400">Date</p>
                                        <p className="text-sm font-bold text-gray-900">{hoveredPoint.point.displayDate}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold text-gray-400">Max Weight</p>
                                        <p className="text-sm font-bold text-gray-900">{hoveredPoint.point.maxWeight} kg</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-semibold text-gray-400">Total Volume</p>
                                        <p className="text-sm font-bold text-gray-900">{hoveredPoint.point.volume} kg</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-gray-500 font-medium">Hover or tap on any point on the chart to inspect session metrics.</p>
                            )}
                        </div>
                    </div>
                )}
            </main>
            <BottomNav activeTab="progress" onChange={onTabChange} />
        </div>
    );
}

function ExercisesView({
    workout,
    elapsedSeconds,
    onBackToWorkout,
    onExercisesSelected,
    previouslySelectedExercises = [],
    onTabChange,
    selectionMode = false,
}) {
    // Initiera med redan valda övningar
    const [selectedExercises, setSelectedExercises] = useState(() => {
        const initialSet = new Set();
        previouslySelectedExercises.forEach((ex) => {
            initialSet.add(ex.name);
        });
        return initialSet;
    });

    // Uppdatera valda övningar när previouslySelectedExercises ändras
    useEffect(() => {
        const newSet = new Set();
        previouslySelectedExercises.forEach((ex) => {
            newSet.add(ex.name);
        });
        setSelectedExercises(newSet);
    }, [previouslySelectedExercises]);

    const allExercises = [
        { name: "Ab Wheel", group: "Core", avatarType: "image" },
        { name: "Aerobics", group: "Cardio", avatarType: "letter", letter: "A" },
        { name: "Arnold Press (Dumbbell)", group: "Shoulders", avatarType: "image" },
        { name: "Around the World", group: "Chest", avatarType: "image" },
        { name: "Back Extension", group: "Back", avatarType: "image" },
        { name: "Barbell Bench Press", group: "Chest", avatarType: "image" },
        { name: "Barbell Curl", group: "Biceps", avatarType: "image" },
        { name: "Bent Over Row", group: "Back", avatarType: "image" },
        { name: "Box Jump", group: "Plyometrics", avatarType: "image" },
        { name: "Bulgarian Split Squat", group: "Legs", avatarType: "image" },
        { name: "Cable Fly", group: "Chest", avatarType: "image" },
        { name: "Cable Row", group: "Back", avatarType: "image" },
        { name: "Calf Raise", group: "Calves", avatarType: "image" },
        { name: "Chest Fly Machine", group: "Chest", avatarType: "image" },
        { name: "Chin Up", group: "Back", avatarType: "image" },
        { name: "Crunch", group: "Abs", avatarType: "image" },
        { name: "Deadlift", group: "Back", avatarType: "image" },
        { name: "Dips", group: "Triceps", avatarType: "image" },
        { name: "Dumbbell Fly", group: "Chest", avatarType: "image" },
        { name: "Dumbbell Press", group: "Shoulders", avatarType: "image" },
        { name: "Front Raise", group: "Shoulders", avatarType: "image" },
        { name: "Good Morning", group: "Back", avatarType: "image" },
        { name: "Hammer Curl", group: "Biceps", avatarType: "image" },
        { name: "Hip Thrust", group: "Glutes", avatarType: "image" },
        { name: "Incline Bench Press", group: "Chest", avatarType: "image" },
        { name: "Jump Rope", group: "Cardio", avatarType: "image" },
        { name: "Lateral Raise", group: "Shoulders", avatarType: "image" },
        { name: "Leg Curl", group: "Hamstrings", avatarType: "image" },
        { name: "Leg Press", group: "Legs", avatarType: "image" },
        { name: "Lunges", group: "Legs", avatarType: "image" },
        { name: "Overhead Press", group: "Shoulders", avatarType: "image" },
        { name: "Pull Up", group: "Back", avatarType: "image" },
        { name: "Push Up", group: "Chest", avatarType: "image" },
        { name: "Romanian Deadlift", group: "Hamstrings", avatarType: "image" },
        { name: "Shoulder Press", group: "Shoulders", avatarType: "image" },
        { name: "Squat", group: "Legs", avatarType: "image" },
        { name: "Tricep Extension", group: "Triceps", avatarType: "image" },
        { name: "Tricep Pushdown", group: "Triceps", avatarType: "image" },
        { name: "Upright Row", group: "Shoulders", avatarType: "image" },
    ];

    // Organisera övningar efter första bokstaven
    const exercisesByLetter = allExercises.reduce((acc, ex) => {
        const firstLetter = ex.name[0].toUpperCase();
        if (!acc[firstLetter]) {
            acc[firstLetter] = [];
        }
        acc[firstLetter].push(ex);
        return acc;
    }, {});

    const toggleExercise = (exerciseName) => {
        setSelectedExercises((prev) => {
            const next = new Set(prev);
            if (next.has(exerciseName)) {
                next.delete(exerciseName);
            } else {
                next.add(exerciseName);
            }
            return next;
        });
    };

    const handleConfirm = () => {
        // Hämta fullständig data för valda övningar
        const selectedExercisesData = allExercises.filter((ex) =>
            selectedExercises.has(ex.name)
        );
        onExercisesSelected(selectedExercisesData);
        onBackToWorkout();
    };

    return (
        <div className="flex min-h-screen flex-col bg-white pb-16 animate-fadeIn">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6 text-black">
                <h1 className="text-4xl font-semibold tracking-tight">
                    {selectionMode ? "Add exercises" : "Add exercises"}
                </h1>
                <div className="flex items-center gap-5 text-gray-700">
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-8 overflow-y-auto pb-28 text-black">
                {Object.keys(exercisesByLetter)
                    .sort()
                    .map((letter) => (
                        <div key={letter} className="mb-6">
                            <p className="mb-4 text-lg font-semibold">{letter}</p>
                            <ul className="space-y-1">
                                {exercisesByLetter[letter].map((ex) => {
                                    const isSelected = selectedExercises.has(ex.name);
                                    return (
                                        <li
                                            key={ex.name}
                                            onClick={() => toggleExercise(ex.name)}
                                            className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors ${isSelected
                                                ? "bg-blue-50 text-blue-900"
                                                : "hover:bg-gray-50 text-gray-900"
                                                }`}
                                        >
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold">{ex.name}</p>
                                                <p className="text-xs text-gray-500">{ex.group}</p>
                                            </div>
                                            {isSelected && (
                                                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm">
                                                    <svg
                                                        className="h-4 w-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={3}
                                                            d="M5 13l4 4L19 7"
                                                        />
                                                    </svg>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
            </main>

            {/* Floating Action Button */}
            {
                selectedExercises.size > 0 && (
                    <button
                        onClick={handleConfirm}
                        className="fixed bottom-24 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg hover:bg-blue-600 transition-all active:scale-95"
                        aria-label="Confirm selection"
                    >
                        <svg
                            className="h-6 w-6 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                            />
                        </svg>
                    </button>
                )
            }

            {
                !selectionMode && (
                    <div className="fixed bottom-10 left-0 right-0">
                        <div className="mx-auto w-full max-w-5xl rounded-t-2xl bg-white pb-2 pt-2 shadow-[0_-2px_8px_rgba(0,0,0,0.1)]">
                            <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-gray-300" />
                            <div className="text-center text-sm font-semibold">
                                {workout?.name || "Morning Workout"}
                            </div>
                            <div className="text-center text-xs text-gray-500">
                                {formatTime(elapsedSeconds)}
                            </div>
                        </div>
                    </div>
                )
            }

            {!selectionMode && <BottomNav activeTab="exercises" onChange={onTabChange || (() => { })} />}
        </div >
    );
}

export default function App() {
    const [workouts, setWorkouts] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [activeWorkout, setActiveWorkout] = useState(null);
    const [isWorkoutMinimized, setIsWorkoutMinimized] = useState(false);
    const [elapsed, setElapsed] = useState(3);
    const [activeTab, setActiveTab] = useState("workout"); // "workout" | "exercises"
    const [selectedExercises, setSelectedExercises] = useState([]);
    const [exerciseSets, setExerciseSets] = useState({});
    const [exerciseRestTimes, setExerciseRestTimes] = useState({});
    const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
    const [tempTemplate, setTempTemplate] = useState({ name: "New template", exercises: [] });
    const [isEditingTemplateName, setIsEditingTemplateName] = useState(false);
    const [showTemplateMenu, setShowTemplateMenu] = useState(false);
    const [userTemplates, setUserTemplates] = useState([]);
    const [activeTemplateMenu, setActiveTemplateMenu] = useState(null);
    const [previewingTemplate, setPreviewingTemplate] = useState(null);
    const [isEditingExistingTemplate, setIsEditingExistingTemplate] = useState(false);
    const [editingTemplateIndex, setEditingTemplateIndex] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            // Load cached data from localStorage first (instant, no network needed)
            try {
                const cachedWorkouts = localStorage.getItem("gymtracker_workouts");
                const cachedTemplates = localStorage.getItem("gymtracker_templates");
                if (cachedWorkouts) setWorkouts(JSON.parse(cachedWorkouts));
                if (cachedTemplates) setUserTemplates(JSON.parse(cachedTemplates));
            } catch (e) {
                console.warn("Could not read from localStorage", e);
            }

            // Then try to fetch fresh data from backend
            try {
                const [workoutsRes, templatesRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/data`),
                    fetch(`${API_BASE_URL}/templates`),
                ]);

                if (workoutsRes.ok) {
                    const workoutsJson = await workoutsRes.json();
                    setWorkouts(workoutsJson);
                    localStorage.setItem("gymtracker_workouts", JSON.stringify(workoutsJson));
                }

                if (templatesRes.ok) {
                    const templatesJson = await templatesRes.json();
                    setUserTemplates(templatesJson);
                    localStorage.setItem("gymtracker_templates", JSON.stringify(templatesJson));
                }
            } catch (err) {
                console.warn("Backend unavailable, using cached data", err);
            }
        };

        fetchData();
    }, []);

    // Timer går när ett pass är aktivt
    useEffect(() => {
        if (!activeWorkout) {
            return;
        }
        const id = setInterval(() => {
            setElapsed((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(id);
    }, [activeWorkout]);

    const handleStartEmptyWorkout = async () => {
        setIsCreating(true);
        try {
            // Start workout locally; save to backend when finishing
            setActiveWorkout({ name: "Morning Workout" });
            setSelectedExercises([]); // Reset selected exercises for new workout
            setExerciseSets({});
            setExerciseRestTimes({});
            setElapsed(3);
            setActiveTab("workout");
        } catch {
            // backend kanske inte kör – visa ändå vyn
            setActiveWorkout({ name: "Morning Workout" });
            setSelectedExercises([]); // Reset selected exercises for new workout
            setExerciseSets({});
            setExerciseRestTimes({});
            setElapsed(3);
            setActiveTab("workout");
        } finally {
            setIsCreating(false);
        }
    };

    const handleStartWorkoutFromTemplate = (template) => {
        setPreviewingTemplate(null); // Clear preview when starting
        setActiveWorkout({ name: template.name });
        setSelectedExercises(template.exercises.map(ex => ({ name: ex.name, group: ex.group })));

        const initialSets = {};
        const initialRestTimes = {};

        template.exercises.forEach(ex => {
            // Map sets, resetting 'completed' to false
            initialSets[ex.name] = ex.sets.map(s => ({ ...s, completed: false }));
            initialRestTimes[ex.name] = ex.restTime || 120;
        });

        setExerciseSets(initialSets);
        setExerciseRestTimes(initialRestTimes);
        setElapsed(0);
        setActiveTab("workout");
    };

    const handleBackToList = () => {
        setActiveWorkout(null);
        setSelectedExercises([]); // Clear selected exercises when canceling
        setExerciseSets({});
        setExerciseRestTimes({});
        setElapsed(3);
        setActiveTab("workout");
    };

    const handleFinishWorkout = async ({ name, durationSeconds, exercises }) => {
        try {
            const res = await fetch(`${API_BASE_URL}/data`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    durationSeconds,
                    exercises,
                }),
            });
            if (res.ok) {
                const created = await res.json();
                setWorkouts((prev) => {
                    const next = [created, ...prev];
                    localStorage.setItem("gymtracker_workouts", JSON.stringify(next));
                    return next;
                });
            } else {
                throw new Error("Backend error");
            }
        } catch (e) {
            console.warn("Backend not available, saving locally", e);
            // Fallback: add to local state anyway so user sees it
            const localWorkout = {
                id: generateId(),
                name,
                durationSeconds,
                exercises,
                completedAt: new Date().toISOString(),
            };
            setWorkouts((prev) => {
                const next = [localWorkout, ...prev];
                localStorage.setItem("gymtracker_workouts", JSON.stringify(next));
                return next;
            });
        } finally {
            setIsWorkoutMinimized(false);
            handleBackToList();
        }
    };

    const handleAddExercise = () => {
        setActiveTab("exercises");
    };

    const handleRemoveExercise = (exerciseName) => {
        setSelectedExercises((prev) => prev.filter((ex) => ex.name !== exerciseName));
        setExerciseSets((prev) => {
            const next = { ...prev };
            delete next[exerciseName];
            return next;
        });
    };

    const handleRenameActiveWorkout = (newName) => {
        setActiveWorkout(prev => ({ ...prev, name: newName }));
    };

    const handleBackToWorkout = () => {
        setActiveTab("workout");
    };

    const handleTabChange = (tabKey) => {
        setActiveTab(tabKey);
    };

    const handleCreateTemplate = () => {
        setTempTemplate({ name: "New template", exercises: [] });
        setIsCreatingTemplate(true);
        setActiveTab("create-template");
    };

    const handleTemplateExercisesSelected = (newExercises) => {
        setTempTemplate((prev) => {
            const existingNames = new Set(prev.exercises.map((ex) => ex.name));
            const uniqueNew = newExercises
                .filter((ex) => !existingNames.has(ex.name))
                .map((ex) => ({
                    ...ex,
                    sets: [{ weight: "", reps: "", time: "", completed: false }],
                    restTime: 120,
                }));
            return {
                ...prev,
                exercises: [...prev.exercises, ...uniqueNew],
            };
        });
        setActiveTab("create-template");
    };

    const handleUpdateTemplateRestTime = (exerciseName, seconds) => {
        setTempTemplate((prev) => {
            const newExercises = prev.exercises.map((ex) => {
                if (ex.name === exerciseName) {
                    return { ...ex, restTime: seconds };
                }
                return ex;
            });
            return { ...prev, exercises: newExercises };
        });
    };

    const handleUpdateTemplateSet = (exerciseName, setIndex, data) => {
        setTempTemplate((prev) => {
            const newExercises = prev.exercises.map((ex) => {
                if (ex.name === exerciseName) {
                    const newSets = [...ex.sets];
                    newSets[setIndex] = { ...newSets[setIndex], ...data };
                    return { ...ex, sets: newSets };
                }
                return ex;
            });
            return { ...prev, exercises: newExercises };
        });
    };

    const handleAddTemplateSet = (exerciseName) => {
        setTempTemplate((prev) => {
            const newExercises = prev.exercises.map((ex) => {
                if (ex.name === exerciseName) {
                    return {
                        ...ex,
                        sets: [...ex.sets, { weight: "", reps: "", time: "", completed: false }],
                    };
                }
                return ex;
            });
            return { ...prev, exercises: newExercises };
        });
    };


    const handleRemoveTemplateExercise = (exerciseName) => {
        setTempTemplate((prev) => ({
            ...prev,
            exercises: prev.exercises.filter((ex) => ex.name !== exerciseName),
        }));
    };

    const handleRemoveTemplateSet = (exerciseName, setIndex) => {
        setTempTemplate((prev) => {
            const newExercises = prev.exercises.map((ex) => {
                if (ex.name === exerciseName) {
                    const newSets = ex.sets.filter((_, idx) => idx !== setIndex);
                    return { ...ex, sets: newSets };
                }
                return ex;
            });
            return { ...prev, exercises: newExercises };
        });
    };

    const handleUpdateTemplateName = (newName) => {
        setTempTemplate(prev => ({ ...prev, name: newName }));
        setIsEditingTemplateName(false);
    };

    const handleDeleteTemplate = async (idx) => {
        const template = userTemplates[idx];
        if (template.id) {
            try {
                await fetch(`${API_BASE_URL}/templates/${template.id}`, {
                    method: "DELETE",
                });
            } catch (err) {
                console.warn("Failed to delete template from backend", err);
            }
        }
        setUserTemplates((prev) => {
            const next = prev.filter((_, i) => i !== idx);
            localStorage.setItem("gymtracker_templates", JSON.stringify(next));
            return next;
        });
        setActiveTemplateMenu(null);
    };

    const handleEditTemplate = (idx) => {
        const templateToEdit = userTemplates[idx];
        setTempTemplate(JSON.parse(JSON.stringify(templateToEdit)));
        setIsEditingExistingTemplate(true);
        setEditingTemplateIndex(idx);
        setIsCreatingTemplate(true);
        setActiveTab("create-template");
        setActiveTemplateMenu(null);
    };
    const handleExercisesSelected = (newExercises) => {
        // Lägg till nya övningar till de befintliga, undvik dubbletter
        setSelectedExercises((prev) => {
            const existingNames = new Set(prev.map((ex) => ex.name));
            const uniqueNewExercises = newExercises.filter(
                (ex) => !existingNames.has(ex.name)
            );
            return [...prev, ...uniqueNewExercises];
        });

        // Initialize state for new exercises
        setExerciseSets(prev => {
            const next = { ...prev };
            newExercises.forEach(ex => {
                if (!next[ex.name]) {
                    next[ex.name] = [{ completed: false }];
                }
            });
            return next;
        });
    };

    const templateCount = userTemplates.length;

    const renderMinimizedBar = () => {
        if (!activeWorkout) return null;
        return (
            <div className="fixed bottom-[72px] left-0 right-0 z-50 cursor-pointer px-4" onClick={() => { setActiveTab("workout"); setIsWorkoutMinimized(false); }}>
                <div className="mx-auto w-full max-w-5xl rounded-lg bg-white pb-3 pt-3 px-5 shadow-[0_2px_12px_rgba(0,0,0,0.1)] border border-gray-200 flex items-center justify-between">
                    <div>
                        <div className="text-sm font-semibold text-[#3BA9FF]">
                            {activeWorkout.name || "Morning Workout"}
                        </div>
                        <div className="text-xs text-gray-500">
                            {formatTime(elapsed)}
                        </div>
                    </div>
                    <div className="text-[#3BA9FF]">
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                    </div>
                </div>
            </div>
        );
    };

    // Routing mellan vyer
    if (activeTab === "history") {
        return (
            <>
                <HistoryView workouts={workouts} onTabChange={handleTabChange} />
                {renderMinimizedBar()}
            </>
        );
    }

    if (activeTab === "progress") {
        return (
            <>
                <ProgressView workouts={workouts} onTabChange={handleTabChange} />
                {renderMinimizedBar()}
            </>
        );
    }



    // Template Preview Routing
    if (previewingTemplate && !activeWorkout) {
        return (
            <TemplatePreviewView
                template={previewingTemplate}
                onClose={() => setPreviewingTemplate(null)}
                onStartWorkout={() => handleStartWorkoutFromTemplate(previewingTemplate)}
            />
        );
    }

    // Visa AllExercisesView när man klickar på Exercises-fliken
    // (Om man har en minimerad workout kan man också se alla övningar, men låt oss i nuläget
    // behålla så att Exercises-fliken fungerar som selection view för aktiva workouts om inte minimerad)
    if (!activeWorkout && activeTab === "exercises") {
        return <AllExercisesView onTabChange={handleTabChange} />;
    }

    // Template Creation/Editing Routing
    if (isCreatingTemplate && activeTab === "create-template") {
        return (
            <NewTemplateView
                template={tempTemplate}
                isEditing={isEditingExistingTemplate}
                onClose={() => {
                    setIsCreatingTemplate(false);
                    setIsEditingExistingTemplate(false);
                    setEditingTemplateIndex(null);
                    setActiveTab("workout");
                }}
                onSave={async () => {
                    try {
                        const res = await fetch(`${API_BASE_URL}/templates`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(tempTemplate),
                        });
                        if (res.ok) {
                            const saved = await res.json();
                            setUserTemplates((prev) => {
                                let next;
                                if (isEditingExistingTemplate) {
                                    next = prev.map((t, i) => i === editingTemplateIndex ? saved : t);
                                } else {
                                    next = [...prev, saved];
                                }
                                localStorage.setItem("gymtracker_templates", JSON.stringify(next));
                                return next;
                            });
                        } else {
                            // Fallback if backend fails
                            setUserTemplates((prev) => {
                                let next;
                                if (isEditingExistingTemplate) {
                                    next = prev.map((t, i) => i === editingTemplateIndex ? tempTemplate : t);
                                } else {
                                    next = [...prev, { ...tempTemplate, id: generateId() }];
                                }
                                localStorage.setItem("gymtracker_templates", JSON.stringify(next));
                                return next;
                            });
                        }
                    } catch (err) {
                        console.warn("Failed to save template to backend", err);
                        setUserTemplates((prev) => {
                            let next;
                            if (isEditingExistingTemplate) {
                                next = prev.map((t, i) => i === editingTemplateIndex ? tempTemplate : t);
                            } else {
                                next = [...prev, { ...tempTemplate, id: generateId() }];
                            }
                            localStorage.setItem("gymtracker_templates", JSON.stringify(next));
                            return next;
                        });
                    }
                    setIsCreatingTemplate(false);
                    setIsEditingExistingTemplate(false);
                    setEditingTemplateIndex(null);
                    setActiveTab("workout");
                }}
                onAddExercise={() => setActiveTab("template-exercises")}
                onUpdateSet={handleUpdateTemplateSet}
                onAddSet={handleAddTemplateSet}
                onRemoveSet={handleRemoveTemplateSet}
                onMenuClick={() => setShowTemplateMenu(true)}
                showMenu={showTemplateMenu}
                onCloseMenu={() => setShowTemplateMenu(false)}
                onEditName={() => setIsEditingTemplateName(true)}
                isEditingName={isEditingTemplateName}
                onCancelEditName={() => setIsEditingTemplateName(false)}
                onSaveEditName={handleUpdateTemplateName}
                onRemoveExercise={handleRemoveTemplateExercise}
                onUpdateRestTime={handleUpdateTemplateRestTime}
            />
        );
    }

    if (isCreatingTemplate && activeTab === "template-exercises") {
        return (
            <ExercisesView
                workout={tempTemplate}
                onBackToWorkout={() => setActiveTab("create-template")}
                onExercisesSelected={handleTemplateExercisesSelected}
                previouslySelectedExercises={tempTemplate.exercises}
                selectionMode={true} // New prop to show checkmark FAB
            />
        );
    }

    // Visa ExercisesView när man är i en aktiv workout och klickar på ADD EXERCISE
    if (activeWorkout && activeTab === "exercises") {
        return (
            <>
                <ExercisesView
                    workout={activeWorkout}
                    elapsedSeconds={elapsed}
                    onBackToWorkout={handleBackToWorkout}
                    onExercisesSelected={handleExercisesSelected}
                    previouslySelectedExercises={selectedExercises}
                    onTabChange={(tab) => {
                        if (tab === "workout") {
                            handleBackToWorkout();
                        }
                    }}
                />
                {isWorkoutMinimized && renderMinimizedBar()}
            </>
        );
    }

    if (activeWorkout && activeTab === "workout" && !isWorkoutMinimized) {
        return (
            <ActiveWorkoutView
                workout={activeWorkout}
                elapsedSeconds={elapsed}
                onBackToList={handleBackToList}
                onAddExercise={handleAddExercise}
                onRemoveExercise={handleRemoveExercise}
                selectedExercises={selectedExercises}
                initialSets={exerciseSets}
                onSetsChange={setExerciseSets}
                onFinish={handleFinishWorkout}
                onRename={handleRenameActiveWorkout}
                onMinimize={() => setIsWorkoutMinimized(true)}
                initialRestTimes={exerciseRestTimes}
                onRestTimeChange={setExerciseRestTimes}
            />
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-white pb-16 animate-fadeIn">
            <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-6">
                <div className="text-left">
                    <h1 className="text-4xl font-semibold tracking-tight">Workout</h1>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-10">
                <section className="mb-8">
                    <h2 className="mb-4 text-lg font-semibold tracking-tight">
                        Quick start
                    </h2>
                    <button
                        onClick={handleStartEmptyWorkout}
                        className="w-full rounded-md bg-primary py-4 text-center text-sm font-semibold uppercase tracking-wide text-white shadow-sm hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-400"
                        disabled={isCreating}
                    >
                        {isCreating ? "Creating workout..." : "Start an empty workout"}
                    </button>
                </section>

                <section className="mb-4">
                    <h2 className="text-xl font-semibold tracking-tight">Templates</h2>
                </section>

                <section className="mb-3 flex items-center justify-between text-sm">
                    <p className="font-semibold">
                        My Templates ({templateCount})
                    </p>
                </section>

                <section className="mt-1 flex-1 pb-24">
                    <div className="flex flex-col gap-4">
                        {userTemplates.map((template, idx) => (
                            <div
                                key={idx}
                                onClick={() => setPreviewingTemplate(template)}
                                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-blue-200 hover:bg-gray-50 transition-all cursor-pointer group"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="text-base font-bold text-gray-900 group-hover:text-blue-600">
                                        {template.name}
                                    </h3>
                                    <div className="relative">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveTemplateMenu(activeTemplateMenu === idx ? null : idx);
                                            }}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM18 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                        </button>
                                        {activeTemplateMenu === idx && (
                                            <>
                                                <div
                                                    className="fixed inset-0 z-10"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveTemplateMenu(null);
                                                    }}
                                                />
                                                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg bg-[#2C2C2E] py-1 shadow-xl ring-1 ring-black ring-opacity-5">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteTemplate(idx);
                                                        }}
                                                        className="block w-full px-4 py-3 text-left text-sm font-semibold text-white hover:bg-white/10"
                                                    >
                                                        Delete
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleEditTemplate(idx);
                                                        }}
                                                        className="block w-full px-4 py-3 text-left text-sm font-semibold text-white hover:bg-white/10 border-t border-[#3A3A3C]"
                                                    >
                                                        Edit
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="mt-1 text-sm text-gray-600">
                                    {template.exercises.map((ex, exIdx) => (
                                        <span key={exIdx}>
                                            {ex.sets.length} x {ex.name}
                                            {exIdx < template.exercises.length - 1 ? ", " : ""}
                                        </span>
                                    ))}
                                </div>
                                <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span>-</span>
                                </div>
                            </div>
                        ))}
                        <button
                            onClick={handleCreateTemplate}
                            className="flex h-40 w-full items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-center hover:bg-gray-100 transition-colors"
                        >
                            <div>
                                <p className="text-base font-semibold text-primary">Tap to Add</p>
                                <p className="mt-1 text-sm text-gray-500">
                                    or drag template here to move
                                </p>
                            </div>
                        </button>
                    </div>
                </section>
            </main>

            {renderMinimizedBar()}
            <BottomNav activeTab="workout" onChange={handleTabChange} />
        </div>
    );
}

