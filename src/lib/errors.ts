export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export class AppError extends Error {
  public readonly userMessage: string;
  public readonly operationType: OperationType;
  public readonly path: string | null;

  constructor(message: string, userMessage: string, operationType: OperationType, path: string | null) {
    super(message);
    this.name = 'AppError';
    this.userMessage = userMessage;
    this.operationType = operationType;
    this.path = path;
  }
}

const friendlyMessages: Record<string, string> = {
  'permission-denied': 'You don\'t have permission to perform this action.',
  'not-found': 'The requested data was not found.',
  'already-exists': 'This item already exists.',
  'resource-exhausted': 'Too many requests. Please try again later.',
  'unavailable': 'Service is temporarily unavailable. Please try again.',
  'unauthenticated': 'Please sign in to continue.',
  'cancelled': 'The operation was cancelled.',
  'deadline-exceeded': 'The operation timed out. Please try again.',
};

function getFriendlyMessage(error: unknown, operationType: OperationType): string {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  for (const [key, message] of Object.entries(friendlyMessages)) {
    if (errorMessage.toLowerCase().includes(key)) {
      return message;
    }
  }

  const actionMap: Record<OperationType, string> = {
    [OperationType.CREATE]: 'create',
    [OperationType.UPDATE]: 'update',
    [OperationType.DELETE]: 'delete',
    [OperationType.LIST]: 'load',
    [OperationType.GET]: 'load',
    [OperationType.WRITE]: 'save',
  };

  return `Failed to ${actionMap[operationType]} data. Please try again.`;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const technicalMessage = error instanceof Error ? error.message : String(error);
  const userMessage = getFriendlyMessage(error, operationType);
  
  // Log technical details without PII
  console.error(`[Firestore ${operationType}] ${path || 'unknown'}: ${technicalMessage}`);
  
  throw new AppError(technicalMessage, userMessage, operationType, path);
}
