
export interface ApiTodo {
    id: number;
    todo: string;
    completed: boolean;
    userId: number;
}

export interface TodosResponse {
    todos: ApiTodo[];
    total: number;
    skip: number;
    limit: number;
}
const API_URL = "https://dummyjson.com/todos?limit=0";

export async function getTodos(): Promise<ApiTodo[]> {
    const response = await fetch(API_URL);

    if (!response.ok) {
        throw new Error("Failed to load tasks");
    }

    const data: TodosResponse = await response.json();

    return data.todos;
}
