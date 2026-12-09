
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";

import DiaryBook from "../../../components/DiaryBook";

import {
  ApiError,
  fetchDiary,
  deleteDiary,
} from "../../../lib/api";

import type { Diary } from "../../../types/diary";

export default function DiaryDetailPage() {
  const { id } = useParams<{ id: string }>();

  return <DiaryDetail key={id} id={id} />;
}

function DiaryDetail({ id }: { id: string }) {
  const router = useRouter();

  const [diary, setDiary] =
    useState<Diary | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 日記全体の削除
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const validId = /^[1-9]\d*$/.test(id);

  // 日記詳細の取得
  useEffect(() => {
    if (!validId) {
      return;
    }

    let active = true;

    async function loadDiary() {
      try {
        const data = await fetchDiary(id);

        if (active) {
          setDiary(data);
        }
      } catch (err) {
        if (active) {
          if (
            err instanceof ApiError &&
            err.status === 404
          ) {
            setError(
              "指定された日記が見つかりません"
            );
          } else {
            setError(
              err instanceof Error
                ? err.message
                : "日記の取得に失敗しました"
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDiary();

    return () => {
      active = false;
    };
  }, [id, validId]);

  // 日記全体を削除
  async function handleDelete() {
    if (!diary || deleting) {
      return;
    }

    const confirmed = window.confirm(
      `「${diary.title}」を削除しますか？\n` +
      "削除した日記は元に戻せません。"
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteDiary(diary.id);

      // 削除成功後に一覧へ戻る
      router.replace("/");
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "日記の削除に失敗しました"
      );

      setDeleting(false);
    }
  }

  return (
    <Container maxW="1100px" py={10}>
      <Stack gap={6}>
        {/* 一覧に戻る */}
        <Box>
          <Button
            asChild
            variant="ghost"
            color="#485780"
          >
            <Link href="/">
              ← 日記一覧へ戻る
            </Link>
          </Button>
        </Box>

        <Heading
          size="2xl"
          color="#2b3748"
        >
          日記の詳細
        </Heading>

        {/* 読み込み中 */}
        {validId && loading && (
          <Flex
            align="center"
            justify="center"
            gap={3}
            py={12}
          >
            <Spinner color="#486780" />

            <Text color="#3d5270">
              日記を読み込んでいます...
            </Text>
          </Flex>
        )}

        {/* 取得エラー */}
        {(!validId || (!loading && error)) && (
          <Box
            role="alert"
            bg="red.50"
            color="red.700"
            p={5}
            borderRadius="lg"
          >
            <Text fontWeight="bold" mb={2}>
              日記を表示できませんでした
            </Text>

            <Text>
              {validId
                ? error
                : "無効な日記IDです"}
            </Text>
          </Box>
        )}

        {/* 日記詳細 */}
        {validId && !loading && !error && diary && (
          <>
            <DiaryBook diary={diary} />

            {/* 編集・日記全体の削除 */}
            <Flex
              justify="flex-end"
              gap={3}
              wrap="wrap"
            >
              {/* 編集ボタン */}
              {deleting ? (
                <Button disabled>
                  編集する
                </Button>
              ) : (
                <Button
                  asChild
                  bg="#485d80"
                  color="white"
                  _hover={{ bg: "#384a69" }}
                >
                  <Link
                    href={`/diaries/${diary.id}/edit`}
                  >
                    編集する
                  </Link>
                </Button>
              )}

              {/* 日記全体の削除ボタン */}
              <Button
                colorPalette="red"
                variant="outline"
                loading={deleting}
                disabled={deleting}
                onClick={handleDelete}
              >
                日記を削除
              </Button>
            </Flex>

            {/* 削除エラー */}
            {deleteError && (
              <Box
                role="alert"
                bg="red.50"
                color="red.700"
                p={4}
                borderRadius="lg"
              >
                {deleteError}
              </Box>
            )}
          </>
        )}
      </Stack>
    </Container>
  );
}
