
"use client";

import { useEffect, useRef, useState } from "react";
import type {
  PointerEvent as ReactPointerEvent,
} from "react";

import {
  Box,
  Button,
  Flex,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";

type DrawingCanvasProps = {
  onImageReady: (file: File) => void;
};

// 絵日記の画像枠に合わせた比率
const WIDTH = 800;
const HEIGHT = 700;

const MAX_IMAGE_SIZE = 5_000_000;
const MAX_HISTORY = 20;

const COLORS = [
  "#222222",
  "#DF5656",
  "#EABF4B",
  "#64B779",
  "#4F8BD2",
  "#A96BC5",
];

export default function DrawingCanvas({
  onImageReady,
}: DrawingCanvasProps) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const pointerIdRef =
    useRef<number | null>(null);

  const historyRef =
    useRef<ImageData[]>([]);

  const [tool, setTool] =
    useState<"pen" | "eraser">("pen");

  const [color, setColor] =
    useState("#222222");

  const [brushSize, setBrushSize] =
    useState(6);

  const [historyCount, setHistoryCount] =
    useState(1);

  const [message, setMessage] =
    useState("");

  // キャンバスの初期化
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    historyRef.current = [
      ctx.getImageData(0, 0, WIDTH, HEIGHT),
    ];
  }, []);

  // マウス・タッチ位置の座標変換
  function getPosition(
    event: ReactPointerEvent<HTMLCanvasElement>
  ) {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();

    return {
      x:
        (event.clientX - rect.left) *
        (canvas.width / rect.width),
      y:
        (event.clientY - rect.top) *
        (canvas.height / rect.height),
    };
  }

  // 描画履歴の保存
  function saveHistory() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!ctx) return;

    historyRef.current.push(
      ctx.getImageData(0, 0, WIDTH, HEIGHT)
    );

    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    }

    setHistoryCount(
      historyRef.current.length
    );
  }

  // ペン・消しゴム設定
  function configureBrush(
    ctx: CanvasRenderingContext2D
  ) {
    const drawColor =
      tool === "eraser"
        ? "#ffffff"
        : color;

    ctx.strokeStyle = drawColor;
    ctx.fillStyle = drawColor;

    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  // 描画開始
  function handlePointerDown(
    event: ReactPointerEvent<HTMLCanvasElement>
  ) {
    if (
      pointerIdRef.current !== null ||
      (
        event.pointerType === "mouse" &&
        event.button !== 0
      )
    ) {
      return;
    }

    const canvas = event.currentTarget;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    event.preventDefault();

    pointerIdRef.current = event.pointerId;

    canvas.setPointerCapture(event.pointerId);

    const { x, y } = getPosition(event);

    configureBrush(ctx);

    ctx.beginPath();
    ctx.arc(
      x,
      y,
      brushSize / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, y);

    setMessage("");
  }

  // 描画中
  function handlePointerMove(
    event: ReactPointerEvent<HTMLCanvasElement>
  ) {
    if (
      pointerIdRef.current !== event.pointerId
    ) {
      return;
    }

    const ctx =
      event.currentTarget.getContext("2d");

    if (!ctx) return;

    event.preventDefault();

    const { x, y } = getPosition(event);

    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  // 描画終了
  function handlePointerUp(
    event: ReactPointerEvent<HTMLCanvasElement>
  ) {
    if (
      pointerIdRef.current !== event.pointerId
    ) {
      return;
    }

    pointerIdRef.current = null;

    const canvas = event.currentTarget;
    const ctx = canvas.getContext("2d");

    ctx?.closePath();

    if (
      canvas.hasPointerCapture(event.pointerId)
    ) {
      canvas.releasePointerCapture(
        event.pointerId
      );
    }

    saveHistory();
  }

  // 元に戻す
  function handleUndo() {
    if (
      pointerIdRef.current !== null ||
      historyRef.current.length <= 1
    ) {
      return;
    }

    const ctx =
      canvasRef.current?.getContext("2d");

    if (!ctx) return;

    historyRef.current.pop();

    const previous =
      historyRef.current[
        historyRef.current.length - 1
      ];

    ctx.putImageData(previous, 0, 0);

    setHistoryCount(
      historyRef.current.length
    );

    setMessage("");
  }

  // 全消去
  function handleClear() {
    if (pointerIdRef.current !== null) {
      return;
    }

    const ctx =
      canvasRef.current?.getContext("2d");

    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    saveHistory();

    setMessage(
      "キャンバスを白紙に戻しました。"
    );
  }

  // PNG画像に変換
  function handleSave() {
    if (pointerIdRef.current !== null) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    setMessage("");

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setMessage(
            "画像の変換に失敗しました。"
          );
          return;
        }

        if (blob.size > MAX_IMAGE_SIZE) {
          setMessage(
            "画像サイズが5MBを超えています。"
          );
          return;
        }

        const file = new File(
          [blob],
          "diary-drawing.png",
          {
            type: "image/png",
          }
        );

        onImageReady(file);

        setMessage(
          "絵をPNG画像として採用しました。"
        );
      },
      "image/png"
    );
  }

  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="#e5dccd"
      borderRadius="xl"
      p={{ base: 3, md: 6 }}
    >
      <Stack gap={4}>
        {/* タイトル */}
        <Flex
          align="center"
          justify="space-between"
          gap={2}
          wrap="wrap"
        >
          <Text
            fontSize="lg"
            fontWeight="bold"
            color="#70563d"
          >
            🎨 お絵描きキャンバス
          </Text>

          <Text
            fontSize="sm"
            color="gray.500"
          >
            {WIDTH} × {HEIGHT} px
          </Text>
        </Flex>

        {/* 描画領域 */}
        <Box
          border="2px solid"
          borderColor="#d9cfc0"
          borderRadius="lg"
          overflow="hidden"
          width="100%"
          maxW="800px"
          mx="auto"
        >
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            aria-label="お絵描きキャンバス"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              backgroundColor: "white",
              cursor: "crosshair",
              touchAction: "none",
            }}
          />
        </Box>

        {/* 操作ツール */}
        <Flex gap={2} wrap="wrap">
          <Button
            type="button"
            size="sm"
            bg={
              tool === "pen"
                ? "#806448"
                : "white"
            }
            color={
              tool === "pen"
                ? "white"
                : "#70563d"
            }
            variant={
              tool === "pen"
                ? "solid"
                : "outline"
            }
            onClick={() => setTool("pen")}
          >
            ✏️ ペン
          </Button>

          <Button
            type="button"
            size="sm"
            bg={
              tool === "eraser"
                ? "#806448"
                : "white"
            }
            color={
              tool === "eraser"
                ? "white"
                : "#70563d"
            }
            variant={
              tool === "eraser"
                ? "solid"
                : "outline"
            }
            onClick={() => setTool("eraser")}
          >
            消しゴム
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            color="#70563d"
            disabled={historyCount <= 1}
            onClick={handleUndo}
          >
            ↶ 元に戻す
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            color="red.600"
            onClick={handleClear}
          >
            全消去
          </Button>
        </Flex>

        {/* ペンの色 */}
        <Box>
          <Text
            fontWeight="bold"
            color="#70563d"
            mb={2}
          >
            ペンの色
          </Text>

          <HStack gap={2} flexWrap="wrap">
            {COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`色 ${item}`}
                aria-pressed={color === item}
                onClick={() => {
                  setColor(item);
                  setTool("pen");
                }}
                style={{
                  backgroundColor: item,
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  cursor: "pointer",
                  border:
                    color === item
                      ? "3px solid #806448"
                      : "2px solid #dddddd",
                }}
              />
            ))}

            <input
              type="color"
              aria-label="自由に色を選択"
              value={color}
              onChange={(event) => {
                setColor(event.target.value);
                setTool("pen");
              }}
              style={{
                width: "38px",
                height: "34px",
                cursor: "pointer",
              }}
            />
          </HStack>
        </Box>

        {/* ペンの太さ */}
        <Box>
          <Text
            fontWeight="bold"
            color="#70563d"
            mb={2}
          >
            線の太さ：{brushSize}px
          </Text>

          <input
            type="range"
            min={2}
            max={24}
            step={1}
            value={brushSize}
            aria-label="線の太さ"
            onChange={(event) =>
              setBrushSize(
                Number(event.target.value)
              )
            }
            style={{
              width: "100%",
              accentColor: "#806448",
            }}
          />
        </Box>

        {/* 採用ボタン */}
        <Button
          type="button"
          bg="#806448"
          color="white"
          size="lg"
          _hover={{
            bg: "#694f38",
          }}
          onClick={handleSave}
        >
          この絵を採用する
        </Button>

        {message && (
          <Text
            fontSize="sm"
            color="#70563d"
            role="status"
          >
            {message}
          </Text>
        )}
      </Stack>
    </Box>
  );
}
