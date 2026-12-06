
import type { Diary, DiaryCreate } from "../types/diary";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_BACKEND_HOST ||
  "http://localhost:8000"
).replace(/\/$/, "");

// HTTPエラー
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// FastAPIからエラーメッセージを取得
async function getErrorMessage(
  response: Response
): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data.detail === "string") {
      return data.detail;
    }

    if (Array.isArray(data.detail)) {
      return data.detail
        .map(
          (error: { msg?: string }) =>
            error.msg || "入力内容に誤りがあります"
        )
        .join("\n");
    }
  } catch {
    // JSON形式以外のエラー
  }

  if (response.status === 404) {
    return "指定された日記が見つかりません";
  }

  return `通信に失敗しました (${response.status})`;
}

// 共通通信処理
async function request(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        cache: "no-store",
        ...options,
      }
    );
  } catch {
    throw new Error(
      "バックエンドに接続できませんでした。サーバーの起動状態を確認してください。"
    );
  }

  if (!response.ok) {
    throw new ApiError(
      await getErrorMessage(response),
      response.status
    );
  }

  return response;
}

// 日記一覧
export async function fetchDiaries(): Promise<Diary[]> {
  const response = await request("/diaries");
  return response.json();
}

// 日記詳細
export async function fetchDiary(
  id: number | string
): Promise<Diary> {
  const response = await request(
    `/diaries/${encodeURIComponent(String(id))}`
  );

  return response.json();
}

// 日記新規登録
export async function createDiary(
  diary: DiaryCreate
): Promise<Diary> {
  const response = await request("/diaries", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(diary),
  });

  return response.json();
}

// 日記編集
export async function updateDiary(
  id: number | string,
  diary: DiaryCreate
): Promise<Diary> {
  const response = await request(
    `/diaries/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(diary),
    }
  );

  return response.json();
}

// 日記削除
export async function deleteDiary(
  id: number | string
): Promise<void> {
  await request(
    `/diaries/${encodeURIComponent(String(id))}`,
    { method: "DELETE" }
  );
}

// 画像アップロード・置き換え
export async function uploadDiaryImage(
  id: number | string,
  file: File
): Promise<void> {
  const formData = new FormData();
  formData.append("file", file);

  await request(
    `/diaries/${encodeURIComponent(String(id))}/image`,
    {
      method: "POST",
      body: formData,
    }
  );
}

// 画像だけ削除
export async function deleteDiaryImage(
  id: number | string
): Promise<void> {
  await request(
    `/diaries/${encodeURIComponent(String(id))}/image`,
    { method: "DELETE" }
  );
}

// image_pathから画像表示用URLを作成
export function getDiaryImageUrl(
  imagePath: string | null
): string | null {
  if (!imagePath) {
    return null;
  }

  return (
    `${API_BASE_URL}/` +
    imagePath.replace(/^\/+/, "")
  );
}
