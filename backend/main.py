
import os
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import (
    Depends,
    FastAPI,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError
from sqlmodel import Session, select

from database import create_db_and_tables, get_session
from models import Diary, utc_now
from schemas import DiaryCreate, DiaryRead


# 画像アップロード設定
UPLOAD_DIR = Path(
    os.getenv("UPLOAD_DIR", "/tmp/picture-diary-uploads")
)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_IMAGE_SIZE = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 12_000_000

ALLOWED_FORMATS = {
    "PNG": ".png",
    "JPEG": ".jpg",
    "WEBP": ".webp",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield


app = FastAPI(
    title="Picture Diary API",
    description="絵日記アプリのバックエンドAPI",
    version="0.2.0",
    lifespan=lifespan,
)


# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 保存した画像を配信する
app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOAD_DIR)),
    name="uploads",
)


# 保存済み画像ファイルを削除する
def remove_image_file(image_path: str | None) -> None:
    if not image_path:
        return

    if not image_path.startswith("/uploads/"):
        return

    filename = image_path.removeprefix("/uploads/")

    # ディレクトリ外のファイルを削除しない
    if not filename or filename != Path(filename).name:
        return

    file_path = UPLOAD_DIR / filename
    file_path.unlink(missing_ok=True)


@app.get("/")
def root():
    return {"message": "FastAPI is running"}


@app.get("/health")
def health():
    return {"status": "ok"}


# 日記の新規登録
@app.post(
    "/diaries",
    response_model=DiaryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_diary(
    diary: DiaryCreate,
    session: Session = Depends(get_session),
):
    db_diary = Diary.model_validate(diary)

    session.add(db_diary)
    session.commit()
    session.refresh(db_diary)

    return db_diary


# 日記一覧取得
@app.get(
    "/diaries",
    response_model=list[DiaryRead],
)
def get_diaries(
    session: Session = Depends(get_session),
):
    statement = select(Diary).order_by(
        Diary.diary_date.desc(),
        Diary.id.desc(),
    )

    return session.exec(statement).all()


# 日記詳細取得
@app.get(
    "/diaries/{diary_id}",
    response_model=DiaryRead,
)
def get_diary(
    diary_id: int,
    session: Session = Depends(get_session),
):
    diary = session.get(Diary, diary_id)

    if diary is None:
        raise HTTPException(
            status_code=404,
            detail="指定された日記が見つかりません",
        )

    return diary


# 日記編集
@app.put(
    "/diaries/{diary_id}",
    response_model=DiaryRead,
)
def update_diary(
    diary_id: int,
    diary: DiaryCreate,
    session: Session = Depends(get_session),
):
    db_diary = session.get(Diary, diary_id)

    if db_diary is None:
        raise HTTPException(
            status_code=404,
            detail="指定された日記が見つかりません",
        )

    db_diary.title = diary.title
    db_diary.content = diary.content
    db_diary.diary_date = diary.diary_date
    db_diary.mood = diary.mood
    db_diary.weather = diary.weather
    db_diary.updated_at = utc_now()

    session.add(db_diary)
    session.commit()
    session.refresh(db_diary)

    return db_diary


# 日記削除
@app.delete(
    "/diaries/{diary_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_diary(
    diary_id: int,
    session: Session = Depends(get_session),
):
    diary = session.get(Diary, diary_id)

    if diary is None:
        raise HTTPException(
            status_code=404,
            detail="指定された日記が見つかりません",
        )

    old_image_path = diary.image_path

    session.delete(diary)
    session.commit()

    # 日記に添付されていた画像も削除
    remove_image_file(old_image_path)

    return Response(status_code=204)


# 画像のアップロード・置き換え
@app.post(
    "/diaries/{diary_id}/image",
    response_model=DiaryRead,
)
def upload_diary_image(
    diary_id: int,
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
):
    diary = session.get(Diary, diary_id)

    if diary is None:
        raise HTTPException(
            status_code=404,
            detail="指定された日記が見つかりません",
        )

    # 5MBを超える画像を拒否する
    contents = file.file.read(MAX_IMAGE_SIZE + 1)

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="画像ファイルが空です",
        )

    if len(contents) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="画像は5MB以下にしてください",
        )

    # ファイルの中身から画像形式を判定
    try:
        with Image.open(BytesIO(contents)) as img:
            image_format = img.format

            if image_format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=415,
                    detail="PNG・JPEG・WebPのみ対応しています",
                )

            if img.width * img.height > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="画像のピクセル数が大きすぎます",
                )

            img.load()

    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
    ) as exc:
        raise HTTPException(
            status_code=400,
            detail="有効な画像ファイルではありません",
        ) from exc

    # 重複しないファイル名を生成
    extension = ALLOWED_FORMATS[image_format]
    filename = f"{uuid4().hex}{extension}"

    saved_path = UPLOAD_DIR / filename
    new_image_path = f"/uploads/{filename}"

    old_image_path = diary.image_path

    # 画像を保存してDBへ反映
    try:
        saved_path.write_bytes(contents)

        diary.image_path = new_image_path
        diary.updated_at = utc_now()

        session.add(diary)
        session.commit()
        session.refresh(diary)

    except Exception:
        # DB登録失敗時は新しい画像を片付ける
        saved_path.unlink(missing_ok=True)
        raise

    # 以前の画像があれば削除
    remove_image_file(old_image_path)

    return diary


# 日記に添付された画像だけを削除
@app.delete(
    "/diaries/{diary_id}/image",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_diary_image(
    diary_id: int,
    session: Session = Depends(get_session),
):
    diary = session.get(Diary, diary_id)

    if diary is None:
        raise HTTPException(
            status_code=404,
            detail="指定された日記が見つかりません",
        )

    old_image_path = diary.image_path

    if old_image_path is not None:
        diary.image_path = None
        diary.updated_at = utc_now()

        session.add(diary)
        session.commit()

        remove_image_file(old_image_path)

    return Response(status_code=204)
