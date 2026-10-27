export interface Command {
    id: string;
    execute: () => void;
    undo: () => void;
    timestamp: number;
}

export interface CommandHistory {
    past: Command[];
    future: Command[];
}
