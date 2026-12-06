
"use client";

import { useEffect, useState } from "react";

import {
  Box,
  Button,
  Container,
  Heading,
  Image,
  Stack,
  Text,
} from "@chakra-ui/react";

import DrawingCanvas from "../../components/DrawingCanvas";

export default function DrawPage() {
  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);

  // 不要になったプレビューURLを解放
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // キャンバスからPNGファイルを受け取る
  function handleImageReady(file: File) {
    const url = URL.createObjectURL(file);

    setPreviewUrl(url);
    setFileName(file.name);
    setFileSize(file.size);
  }

  return (
    <Container maxW="1000px" py={10}>
      <Stack gap={6}>
        <Box>
          <Heading
            size="2xl"
            color="#48392b"
            mb={2}
          >
            お絵描き機能のテスト
          </Heading>

          <Text color="#8a7968">
            絵を描いてPNG画像に変換できるか確認します。
          </Text>
        </Box>

        <DrawingCanvas
          onImageReady={handleImageReady}
        />

        {/* PNG変換後のプレビュー */}
        {previewUrl && (
          <Box
            bg="white"
            p={6}
            borderRadius="xl"
            border="1px solid"
            borderColor="#e5dccd"
          >
            <Stack gap={4}>
              <Heading size="lg" color="#70563d">
                PNG変換成功
              </Heading>

              <Text fontSize="sm" color="#625444">
                ファイル名：{fileName}
              </Text>

              <Text fontSize="sm" color="#625444">
                サイズ：{(fileSize / 1024).toFixed(1)} KB
              </Text>

              <Image
                src={previewUrl}
                alt="描いた絵のプレビュー"
                maxH="400px"
                maxW="100%"
                objectFit="contain"
                mx="auto"
              />

              <Button asChild variant="outline">
                <a
                  href={previewUrl}
                  download="diary-drawing.png"
                >
                  PNG画像をダウンロード
                </a>
              </Button>
            </Stack>
          </Box>
        )}
      </Stack>
    </Container>
  );
}
