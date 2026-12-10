
import { getTodos } from "./api";
import type { ApiTodo } from "./api";
import { getItem, setItem } from "./storage";
import { renderTasks } from "./render";
import type { Task, TaskCategory, CategoryFilter } from "./types";

const STORAGE_KEY = "doneday-tasks";

let tasks: Task[] = [];

let isLoading: boolean = false;
let errorMessage: string = "";
let isEmpty: boolean = false;

let searchTimeout: ReturnType<typeof setTimeout>;

const searchInput =
    document.querySelector<HTMLInputElement>("#search-input");

const categoryFilter =
    document.querySelector<HTMLSelectElement>("#category-filter");

const taskForm =
    document.querySelector<HTMLFormElement>("#task-form");

const taskInput =
    document.querySelector<HTMLInputElement>("#task-input");

const taskCategory =
    document.querySelector<HTMLSelectElement>("#task-category");

const taskError =
    document.querySelector<HTMLParagraphElement>("#task-error");

const loadingMessage =
    document.querySelector<HTMLDivElement>("#loading-message");

const errorMessageElement =
    document.querySelector<HTMLDivElement>("#error-message");

const emptyMessage =
    document.querySelector<HTMLDivElement>("#empty-message");

const retryButton =
    document.querySelector<HTMLButtonElement>("#retry-button");


function updateTasks(): void {
    if (!searchInput || !categoryFilter) return;

    const searchValue: string = searchInput.value.toLowerCase();

    const categoryValue: CategoryFilter =
        categoryFilter.value as CategoryFilter;

    const filteredTasks: Task[] = tasks.filter((task: Task) => {
        const matchesSearch: boolean = task.title
            .toLowerCase()
            .includes(searchValue);

        const matchesCategory: boolean =
            categoryValue === "All" ||
            task.category === categoryValue;

        return matchesSearch && matchesCategory;
    });

    isEmpty = filteredTasks.length === 0 && !isLoading && !errorMessage;

    updateStatus();

    renderTasks(filteredTasks, toggleTask, deleteTask);
}


function updateStatus(): void {
    if (loadingMessage) {
        loadingMessage.hidden = !isLoading;
    }

    if (errorMessageElement) {
        errorMessageElement.hidden = !errorMessage;
    }

    if (emptyMessage) {
        emptyMessage.hidden = !isEmpty;
    }

    if (errorMessageElement) {
        const errorText = errorMessageElement.querySelector("p");

        if (errorText) {
            errorText.textContent = errorMessage;
        }
    }
}


function debounceSearch(): void {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        updateTasks();
    }, 500);
}


function addTask(title: string, category: TaskCategory): void {
    const newTask: Task = {
        id: Date.now(),
        title,
        category,
        completed: false
    };

    tasks.push(newTask);

    setItem<Task[]>(STORAGE_KEY, tasks);

    updateTasks();
}


function toggleTask(id: number): void {
    tasks = tasks.map((task: Task): Task => {
        if (task.id === id) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });

    setItem<Task[]>(STORAGE_KEY, tasks);

    updateTasks();
}


function deleteTask(id: number): void {
    tasks = tasks.filter((task: Task) => task.id !== id);

    setItem<Task[]>(STORAGE_KEY, tasks);

    updateTasks();
}


async function loadTodos(): Promise<void> {
    isLoading = true;
    errorMessage = "";
    isEmpty = false;

    updateStatus();

    try {
        const savedTasks = getItem<Task[] | null>(
            STORAGE_KEY,
            null
        );

        if (savedTasks !== null) {
            tasks = savedTasks;
        } else {
            const apiTodos: ApiTodo[] = await getTodos();

            tasks = apiTodos.map((todo: ApiTodo): Task => ({
                id: todo.id,
                title: todo.todo,
                category: "Personal",
                completed: todo.completed
            }));

            setItem<Task[]>(STORAGE_KEY, tasks);
        }

    } catch (error) {
        errorMessage = error instanceof Error
            ? error.message
            : "Something went wrong.";

    } finally {
        isLoading = false;
        updateTasks();
    }
}


searchInput?.addEventListener("input", debounceSearch);

categoryFilter?.addEventListener("change", updateTasks);


taskForm?.addEventListener("submit", (event: SubmitEvent): void => {
    event.preventDefault();

    if (!taskInput || !taskCategory || !taskError) return;

    const title: string = taskInput.value.trim();

    const category: TaskCategory =
        taskCategory.value as TaskCategory;

    if (title.length < 2) {
        taskError.textContent =
            "Task name must contain at least 2 characters.";
        return;
    }

    if (title.length > 80) {
        taskError.textContent =
            "Task name cannot exceed 80 characters.";
        return;
    }

    taskError.textContent = "";

    addTask(title, category);

    taskForm.reset();
});


retryButton?.addEventListener("click", loadTodos);

loadTodos();
