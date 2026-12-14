
export type TextRun = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  link?: string;
};

export type RichText = TextRun[];

export type ListItem = {
  content: RichText;
  children?: ListItem[];
};

export type TableCell = RichText;

export type Block =
  | {
      type: "p";
      content: RichText;
    }
  | {
      type: "h";
      level: number;
      content: RichText;
    }
  | {
      type: "ul";
      ordered: boolean;
      items: ListItem[];
    }
  | {
      type: "code";
      lang: string;
      text: string;
    }
  | {
      type: "table";
      head: TableCell[];
      rows: TableCell[][];
    };

export type Message = {
  id?: string;
  role: "user" | "assistant";
  blocks: Block[];
};

export type Conversation = {
  id: string;
  title: string;
  messageCount: number;
  messages: Message[];
};

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
  }
}
