
"use client";

import { Box, Flex, Image, Text } from "@chakra-ui/react";

import type { Diary } from "../types/diary";
import { getDiaryImageUrl } from "../lib/api";

import {
  DIARY_COLUMNS,
  DIARY_COLUMN_WIDTH,
  DIARY_TEXT_HEIGHT,
  DIARY_IMAGE_HEIGHT,
  DIARY_MAX_LENGTH,
} from "../lib/diaryLayout";

type DiaryBookProps = {
  diary: Diary;
};

type IconInfo = {
  emoji: string;
  imageSrc?: string;
};

// 天気のアイコン設定
const weatherIcons: Record<string, IconInfo> = {
  晴れ: { emoji: "☀️" },
  曇り: { emoji: "☁️" },
  雨: { emoji: "🌧️" },
  雪: { emoji: "❄️" },
};

// 気分のアイコン設定
const moodIcons: Record<string, IconInfo> = {
  楽しい: { emoji: "😊" },
  普通: { emoji: "😌" },
  悲しい: { emoji: "😢" },
  疲れた: { emoji: "😫" },
  怒り: { emoji: "😠" },
};

// 数字を漢数字に変換
const kanjiDigits = [
  "",
  "一",
  "二",
  "三",
  "四",
  "五",
  "六",
  "七",
  "八",
  "九",
];

function toKanjiNumber(value: number): string {
  if (value < 10) {
    return kanjiDigits[value] ?? String(value);
  }

  const tens = Math.floor(value / 10);
  const ones = value % 10;

  return (
    (tens === 1 ? "" : kanjiDigits[tens]) +
    "十" +
    kanjiDigits[ones]
  );
}

function formatJapaneseDate(date: string): string {
  const [, month, day] = date.split("-");

  return (
    `${toKanjiNumber(Number(month))}月` +
    `${toKanjiNumber(Number(day))}日`
  );
}

// 天気・気分をアイコンで表示
function DiaryStatusIcon({
  value,
  type,
}: {
  value: string | null;
  type: "weather" | "mood";
}) {
  const icons =
    type === "weather" ? weatherIcons : moodIcons;

  const info = value ? icons[value] : undefined;

  if (info?.imageSrc) {
    return (
      <Image
        src={info.imageSrc}
        alt={value ?? ""}
        boxSize="54px"
        objectFit="contain"
      />
    );
  }

  return (
    <Text
      role="img"
      aria-label={value ?? "未記録"}
      fontSize="42px"
      lineHeight="1"
    >
      {info?.emoji ?? "—"}
    </Text>
  );
}

export default function DiaryBook({
  diary,
}: DiaryBookProps) {
  const imageUrl = getDiaryImageUrl(
    diary.image_path
  );

  const bodyWidth =
    DIARY_COLUMNS * DIARY_COLUMN_WIDTH;

  // 表示時の改行は全角空白として扱う
  const normalizedContent = diary.content
    .replace(/\r\n?/g, "\n")
    .replace(/\n/g, "　");

  // 以前に登録した長文もDBから削除しない
  const contentChars = Array.from(
    normalizedContent
  );

  const displayContent = contentChars
    .slice(0, DIARY_MAX_LENGTH)
    .join("");

  const isOverLimit =
    contentChars.length > DIARY_MAX_LENGTH;

  // 固定列数の罫線をCSSで描画する
  const ruledBackground =
    `repeating-linear-gradient(` +
    `to left, ` +
    `transparent 0px, ` +
    `transparent ${DIARY_COLUMN_WIDTH - 1}px, ` +
    `#b5b5b5 ${DIARY_COLUMN_WIDTH - 1}px, ` +
    `#b5b5b5 ${DIARY_COLUMN_WIDTH}px` +
    `)`;

  return (
    <Box width="100%" overflowX="auto" pb={2}>
      <Box
        bg="white"
        border="2px solid #555"
        width="fit-content"
        mx="auto"
        p="12px"
      >
        {/* 日記のタイトル */}
        <Box
          borderBottom="1px solid #777"
          mb="12px"
          pb="10px"
        >
          <Text
            fontSize="xl"
            fontWeight="bold"
            color="#333"
            overflowWrap="anywhere"
          >
            {diary.title}
          </Text>
        </Box>

        <Flex
          align="stretch"
          gap="10px"
        >
          {/* 左側：絵と本文 */}
          <Box
            width={`${bodyWidth}px`}
            flexShrink={0}
          >
            {/* 絵の表示欄 */}
            <Box
              height={`${DIARY_IMAGE_HEIGHT}px`}
              border="2px solid #777"
              borderBottom="none"
              bg="white"
              display="flex"
              alignItems="center"
              justifyContent="center"
              overflow="hidden"
            >
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={`${diary.title}の絵`}
                  width="100%"
                  height="100%"
                  objectFit="contain"
                />
              ) : (
                <Text color="gray.400">
                  まだ絵がありません
                </Text>
              )}
            </Box>

            {/* 本文：8列固定の縦書き */}
            <Box
              width="100%"
              height={`${DIARY_TEXT_HEIGHT}px`}
              border="2px solid #777"
              bg="white"
              overflow="hidden"
              style={{
                backgroundImage: ruledBackground,
              }}
            >
              <Text
                as="p"
                color="#333"
                style={{
                  writingMode: "vertical-rl",
                  textOrientation: "upright",
                  boxSizing: "border-box",
                  width: "100%",
                  height: "100%",
                  fontSize: "22px",
                  lineHeight:
                    `${DIARY_COLUMN_WIDTH}px`,
                  letterSpacing: "1px",
                  paddingTop: "12px",
                  paddingBottom: "12px",
                  whiteSpace: "normal",
                  overflowWrap: "anywhere",
                  overflow: "hidden",
                }}
              >
                {displayContent}
              </Text>
            </Box>
          </Box>

          {/* 右側：日付・天気・気分 */}
          <Box
            width="80px"
            height={`${
              DIARY_IMAGE_HEIGHT + DIARY_TEXT_HEIGHT
            }px`}
            flexShrink={0}
            border="2px solid #777"
            display="flex"
            flexDirection="column"
            bg="white"
          >
            {/* 日付 */}
            <Box
              height="220px"
              flexShrink={0}
              borderBottom="1px solid #999"
              display="flex"
              alignItems="center"
              justifyContent="center"
              p={2}
            >
              <Text
                color="#333"
                style={{
                  writingMode: "vertical-rl",
                  textOrientation: "upright",
                  fontSize: "23px",
                  lineHeight: "1.5",
                  letterSpacing: "2px",
                }}
              >
                {formatJapaneseDate(
                  diary.diary_date
                )}
              </Text>
            </Box>

            {/* 天気 */}
            <Box
              flex="1"
              borderBottom="1px solid #999"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <DiaryStatusIcon
                type="weather"
                value={diary.weather}
              />
            </Box>

            {/* 気分 */}
            <Box
              flex="1"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <DiaryStatusIcon
                type="mood"
                value={diary.mood}
              />
            </Box>
          </Box>
        </Flex>
      </Box>

      {/* 旧仕様の長文がある場合 */}
      {isOverLimit && (
        <Text
          color="orange.700"
          fontSize="sm"
          mt={3}
          textAlign="center"
        >
          この日記は新しい文字数上限を超えているため、
          先頭{DIARY_MAX_LENGTH}文字を表示しています。
          元の本文は保存されたままです。
        </Text>
      )}
    </Box>
  );
}
