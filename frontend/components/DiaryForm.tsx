
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Box,
  Button,
  Flex,
  Image,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";

import DrawingCanvas from "./DrawingCanvas";

import {
  createDiary,
  updateDiary,
  uploadDiaryImage,
  getDiaryImageUrl,
} from "../lib/api";

import { DIARY_MAX_LENGTH } from "../lib/diaryLayout";

import type {
  Diary,
  DiaryCreate,
} from "../types/diary";

type DiaryFormProps = {
  diary?: Diary;
};

const MAX_IMAGE_SIZE = 5_000_000;

const weatherOptions = [
  { value: "晴れ", label: "☀️ 晴れ" },
  { value: "曇り", label: "☁️ 曇り" },
  { value: "雨", label: "🌧️ 雨" },
  { value: "雪", label: "❄️ 雪" },
];

const moodOptions = [
  { value: "楽しい", label: "😊 楽しい" },
  { value: "普通", label: "😌 普通" },
  { value: "悲しい", label: "😢 悲しい" },
  { value: "疲れた", label: "😫 疲れた" },
  { value: "怒り", label: "😠 怒り" },
];

export default function DiaryForm({
  diary,
}: DiaryFormProps) {
  const router = useRouter();
  const isEdit = diary !== undefined;

  // 日記の入力内容
  const [title, setTitle] = useState(
    diary?.title ?? ""
  );

  const [content, setContent] = useState(
    diary?.content ?? ""
  );

  const [diaryDate, setDiaryDate] = useState(
    diary?.diary_date ?? ""
  );

  const [mood, setMood] = useState(
    diary?.mood ?? ""
  );

  const [weather, setWeather] = useState(
    diary?.weather ?? ""
  );

  // 採用した絵
  const [selectedDrawing, setSelectedDrawing] =
    useState<File | null>(null);

  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  // 保存状態
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drawingError, setDrawingError] = useState("");

  // 登録成功後のIDを保持
  const [createdDiaryId, setCreatedDiaryId] =
    useState<number | null>(null);

  const titleLength = Array.from(
    title.trim()
  ).length;

  const contentLength = Array.from(
    content
  ).length;

  const textLocked =
    loading || createdDiaryId !== null;

  // 保存済み画像のURL
  const existingImageUrl = diary
    ? getDiaryImageUrl(diary.image_path)
    : null;

  const displayImageUrl =
    previewUrl ?? existingImageUrl;

  // プレビューURLの後片付け
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // 本文の文字数を制限する
  function handleContentChange(value: string) {
    const chars = Array.from(value);

    if (chars.length <= DIARY_MAX_LENGTH) {
      setContent(value);
    } else {
      setContent(
        chars.slice(0, DIARY_MAX_LENGTH).join("")
      );
    }
  }

  // 描いた絵を採用する
  function handleDrawingReady(file: File) {
    setError("");
    setDrawingError("");

    if (file.type !== "image/png") {
      setDrawingError(
        "絵をPNG形式に変換できませんでした。"
      );
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setDrawingError(
        "絵のサイズは5MB以下にしてください。"
      );
      return;
    }

    setSelectedDrawing(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  // 採用の取り消し
  function clearDrawing() {
    if (loading) return;

    setSelectedDrawing(null);
    setPreviewUrl(null);
    setDrawingError("");
    setError("");
  }

  // 日記保存
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!diaryDate) {
      setError("日付を入力してください");
      return;
    }

    if (!title.trim()) {
      setError("タイトルを入力してください");
      return;
    }

    if (titleLength > 200) {
      setError(
        "タイトルは200文字以内にしてください"
      );
      return;
    }

    if (!content.trim()) {
      setError("本文を入力してください");
      return;
    }

    if (contentLength > DIARY_MAX_LENGTH) {
      setError(
        `本文は${DIARY_MAX_LENGTH}文字以内にしてください`
      );
      return;
    }

    if (
      Array.from(mood).length > 30 ||
      Array.from(weather).length > 30
    ) {
      setError(
        "気分・天気は30文字以内にしてください"
      );
      return;
    }

    if (drawingError) {
      setError(
        "絵のエラーを確認してください"
      );
      return;
    }

    const data: DiaryCreate = {
      title: title.trim(),
      content,
      diary_date: diaryDate,
      mood: mood || null,
      weather: weather || null,
    };

    setLoading(true);

    let savedId: number | null =
      diary?.id ?? createdDiaryId;

    let phase: "diary" | "drawing" =
      createdDiaryId !== null
        ? "drawing"
        : "diary";

    try {
      if (diary) {
        // 既存日記を編集
        await updateDiary(diary.id, data);
        savedId = diary.id;

      } else if (savedId === null) {
        // 日記を新規登録
        const created = await createDiary(data);

        savedId = created.id;
        setCreatedDiaryId(created.id);
      }

      if (savedId === null) {
        throw new Error(
          "日記IDを取得できませんでした"
        );
      }

      // 採用した絵を画像APIで保存
      if (selectedDrawing) {
        phase = "drawing";

        await uploadDiaryImage(
          savedId,
          selectedDrawing
        );
      }

      router.replace(`/diaries/${savedId}`);

    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "通信エラーが発生しました";

      if (
        phase === "drawing" &&
        selectedDrawing
      ) {
        setError(
          "日記の本文は保存されましたが、" +
          "絵のアップロードに失敗しました。\n" +
          "もう一度保存を押すと再試行します。\n" +
          message
        );
      } else {
        setError(
          "日記の保存に失敗しました。\n" +
          message
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      bg="white"
      p={{ base: 5, md: 8 }}
      borderRadius="xl"
      border="1px solid"
      borderColor="#e5dccd"
      boxShadow="sm"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap={6}>
          {/* 日付 */}
          <Box>
            <label
              htmlFor="diary-date"
              className="diary-label"
            >
              日付 *
            </label>

            <Input
              id="diary-date"
              type="date"
              value={diaryDate}
              onChange={(e) =>
                setDiaryDate(e.target.value)
              }
              required
              disabled={textLocked}
              borderColor="#d9cfc0"
            />
          </Box>

          {/* タイトル */}
          <Box>
            <label
              htmlFor="title"
              className="diary-label"
            >
              タイトル *
            </label>

            <Input
              id="title"
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              required
              disabled={textLocked}
              placeholder="今日の出来事"
              borderColor="#d9cfc0"
            />

            <Text
              fontSize="sm"
              textAlign="right"
              color={
                titleLength > 200
                  ? "red.600"
                  : "gray.500"
              }
              mt={1}
            >
              {titleLength} / 200
            </Text>
          </Box>

          {/* 天気・気分 */}
          <SimpleGrid
            columns={{ base: 1, md: 2 }}
            gap={4}
          >
            <Box>
              <label
                htmlFor="weather"
                className="diary-label"
              >
                天気
              </label>

              <select
                id="weather"
                className="diary-select"
                value={weather}
                disabled={textLocked}
                onChange={(e) =>
                  setWeather(e.target.value)
                }
              >
                <option value="">
                  選択してください
                </option>

                {weather &&
                  !weatherOptions.some(
                    (option) =>
                      option.value === weather
                  ) && (
                    <option value={weather}>
                      {weather}
                    </option>
                  )}

                {weatherOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </Box>

            <Box>
              <label
                htmlFor="mood"
                className="diary-label"
              >
                気分
              </label>

              <select
                id="mood"
                className="diary-select"
                value={mood}
                disabled={textLocked}
                onChange={(e) =>
                  setMood(e.target.value)
                }
              >
                <option value="">
                  選択してください
                </option>

                {mood &&
                  !moodOptions.some(
                    (option) =>
                      option.value === mood
                  ) && (
                    <option value={mood}>
                      {mood}
                    </option>
                  )}

                {moodOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </Box>
          </SimpleGrid>

          {/* お絵描き */}
          <Box>
            <Text
              fontWeight="bold"
              color="#70563d"
              mb={3}
            >
              🎨 今日の絵（任意）
            </Text>

            <Text
              color="#8a7968"
              fontSize="sm"
              mb={4}
            >
              絵を描いたら「この絵を採用する」を
              押してください。
            </Text>

            <DrawingCanvas
              onImageReady={handleDrawingReady}
            />

            {selectedDrawing && (
              <Text
                mt={4}
                color="#70563d"
                fontSize="sm"
              >
                描いた絵を採用しました。
              </Text>
            )}

            {/* プレビュー */}
            {displayImageUrl && (
              <Box
                mt={4}
                bg="#f7f3e9"
                p={4}
                borderRadius="lg"
              >
                <Text
                  fontWeight="bold"
                  color="#70563d"
                  mb={3}
                >
                  {selectedDrawing
                    ? "保存する絵のプレビュー"
                    : "現在登録されている絵"}
                </Text>

                <Image
                  src={displayImageUrl}
                  alt="日記に添付する絵"
                  maxW="100%"
                  maxH="340px"
                  objectFit="contain"
                  mx="auto"
                  borderRadius="md"
                />
              </Box>
            )}

            {selectedDrawing && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                mt={3}
                disabled={loading}
                onClick={clearDrawing}
              >
                絵の採用を取り消す
              </Button>
            )}

            {drawingError && (
              <Text
                role="alert"
                color="red.600"
                fontSize="sm"
                mt={3}
              >
                {drawingError}
              </Text>
            )}
          </Box>


          {/* 本文 */}
          <Box>
            <label
              htmlFor="content"
              className="diary-label"
            >
              本文 *
            </label>

            <Textarea
              id="content"
              value={content}
              onChange={(e) =>
                handleContentChange(e.target.value)
              }
              required
              disabled={textLocked}
              placeholder="今日はどんな一日だった？"
              minH="250px"
              lineHeight="1.8"
              borderColor="#d9cfc0"
              resize="vertical"
            />

            <Flex
              justify="space-between"
              align="center"
              mt={2}
              gap={2}
            >
              <Text
                fontSize="xs"
                color="gray.500"
              >
                絵日記は8列・最大135文字
              </Text>

              <Text
                fontSize="sm"
                fontWeight="medium"
                color={
                  contentLength > DIARY_MAX_LENGTH
                    ? "red.600"
                    : "gray.500"
                }
              >
                {contentLength} / {DIARY_MAX_LENGTH}
              </Text>
            </Flex>

            {contentLength > DIARY_MAX_LENGTH && (
              <Text
                role="alert"
                color="red.600"
                fontSize="sm"
                mt={2}
              >
                文字数を135文字以内にしてください。
              </Text>
            )}
          </Box>

          

          {/* 保存エラー */}
          {error && (
            <Box
              role="alert"
              bg="red.50"
              color="red.700"
              p={3}
              borderRadius="md"
              whiteSpace="pre-wrap"
            >
              {error}
            </Box>
          )}

          {/* 保存・キャンセル */}
          <Flex
            justify="flex-end"
            gap={3}
            direction={{
              base: "column",
              sm: "row",
            }}
          >
            {loading ? (
              <Button
                type="button"
                disabled
                variant="outline"
              >
                キャンセル
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                color="#806448"
                borderColor="#d9cfc0"
              >
                <Link
                  href={
                    diary
                      ? `/diaries/${diary.id}`
                      : createdDiaryId !== null
                        ? `/diaries/${createdDiaryId}`
                        : "/"
                  }
                >
                  キャンセル
                </Link>
              </Button>
            )}

            <Button
              type="submit"
              bg="#806448"
              color="white"
              loading={loading}
              disabled={loading}
              _hover={{
                bg: "#694f38",
              }}
            >
              {createdDiaryId !== null
                ? selectedDrawing
                  ? "絵のアップロードを再試行"
                  : "保存済みの日記を見る"
                : isEdit
                  ? "変更を保存する"
                  : "日記を保存する"}
            </Button>
          </Flex>
        </Stack>
      </form>
    </Box>
  );
}
