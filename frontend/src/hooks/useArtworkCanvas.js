import {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import {
  Canvas,
  FabricObject,
  FabricImage,
  IText,
  Rect,
  Circle,
  Line,
} from "fabric";

import {
  readImageFile,
  validateArtwork,
} from "../utils/artworkUtils";

FabricObject.customProperties = [
  ...new Set([
    ...(FabricObject.customProperties || []),
    "id",
    "name",
    "placeholderKey",
  ]),
];

export default function useArtworkCanvas(
  dimensions
) {
  const elementRef = useRef(null);
  const canvasRef = useRef(null);

  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const restoringRef = useRef(false);
  const loadingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(null);
  const [layers, setLayers] = useState([]);
  const [zoom, setZoom] = useState(100);
  const [background, setBackground] =
    useState("#FFFFFF");

  const [historyState, setHistoryState] =
    useState({
      canUndo: false,
      canRedo: false,
    });

  const [validation, setValidation] =
    useState({
      errors: [],
      warnings: [],
      isValid: false,
    });

  const [revision, setRevision] = useState(0);

  const syncCanvas = useCallback(() => {
    const canvas = canvasRef.current;

    if (!canvas || !dimensions) return;

    const active = canvas.getActiveObject();

    setSelected(
      active
        ? {
            id: active.id,
            type: active.type,
            name: active.name,
            fill:
              typeof active.fill === "string"
                ? active.fill
                : "#183B35",
            fontFamily:
              active.fontFamily || "Arial",
            fontSize: active.fontSize || 24,
            fontWeight:
              active.fontWeight || "normal",
            fontStyle:
              active.fontStyle || "normal",
            textAlign:
              active.textAlign || "left",
            angle: active.angle || 0,
            opacity: active.opacity ?? 1,
          }
        : null
    );

    setLayers(
      canvas.getObjects().map((object) => ({
        id: object.id,
        name: object.name || object.type,
        type: object.type,
        visible: object.visible,
      })).reverse()
    );

    setBackground(
      typeof canvas.backgroundColor === "string"
        ? canvas.backgroundColor
        : "#FFFFFF"
    );

    setValidation(
      validateArtwork(canvas, dimensions)
    );

    setHistoryState({
      canUndo: historyIndexRef.current > 0,

      canRedo:
        historyIndexRef.current <
        historyRef.current.length - 1,
    });

    setRevision((value) => value + 1);
  }, [dimensions]);

  const saveHistory = useCallback(() => {
    const canvas = canvasRef.current;

    if (
      !canvas ||
      restoringRef.current ||
      loadingRef.current
    ) {
      return;
    }

    const snapshot = JSON.stringify(
      canvas.toObject()
    );

    if (
      historyRef.current[
        historyIndexRef.current
      ] === snapshot
    ) {
      syncCanvas();
      return;
    }

    historyRef.current =
      historyRef.current.slice(
        0,
        historyIndexRef.current + 1
      );

    historyRef.current.push(snapshot);

    if (historyRef.current.length > 30) {
      historyRef.current.shift();
    }

    historyIndexRef.current =
      historyRef.current.length - 1;

    syncCanvas();
  }, [syncCanvas]);

  useEffect(() => {
    if (!elementRef.current || !dimensions) {
      return;
    }

    const canvas = new Canvas(
      elementRef.current,
      {
        width: dimensions.totalWidth,
        height: dimensions.totalHeight,
        backgroundColor: "#FFFFFF",
        preserveObjectStacking: true,
        selection: true,
        enableRetinaScaling: true,
      }
    );

    canvasRef.current = canvas;

    historyRef.current = [
      JSON.stringify(canvas.toObject()),
    ];

    historyIndexRef.current = 0;

    canvas.on("object:added", saveHistory);
    canvas.on("object:removed", saveHistory);
    canvas.on("object:modified", saveHistory);
    canvas.on("text:changed", saveHistory);

    canvas.on("selection:created", syncCanvas);
    canvas.on("selection:updated", syncCanvas);
    canvas.on("selection:cleared", syncCanvas);

    setReady(true);
    syncCanvas();

    return () => {
      canvas.off();
      canvasRef.current = null;
      canvas.dispose();
    };
  }, [dimensions, saveHistory, syncCanvas]);

  const addObject = useCallback(
    (object, name) => {
      const canvas = canvasRef.current;

      if (!canvas) return;

      object.set({
        id: crypto.randomUUID(),
        name,
        originX: "center",
        originY: "center",
        left: dimensions.totalWidth / 2,
        top: dimensions.totalHeight / 2,
        cornerColor: "#168477",
        borderColor: "#168477",
        transparentCorners: false,
        cornerSize: 8,
      });

      canvas.add(object);
      canvas.setActiveObject(object);
      canvas.requestRenderAll();

      syncCanvas();
    },
    [dimensions, syncCanvas]
  );

  function addText() {
    const fontSize = Math.max(
      8,
      Math.min(
        32,
        dimensions.width / 8
      )
    );

    const text = new IText("Your text", {
      fontFamily: "Arial",
      fontSize,
      fill: "#183B35",
      textAlign: "center",
    });

    addObject(text, "Text");
  }

  function addShape(type) {
    const size = Math.min(
      dimensions.width,
      dimensions.height
    ) / 3;

    let object;

    if (type === "rectangle") {
      object = new Rect({
        width: size,
        height: size * 0.7,
        fill: "#168477",
        rx: 3,
        ry: 3,
      });
    }

    if (type === "circle") {
      object = new Circle({
        radius: size / 2,
        fill: "#168477",
      });
    }

    if (type === "line") {
      object = new Line(
        [0, 0, size, 0],
        {
          stroke: "#183B35",
          strokeWidth: 2,
        }
      );
    }

    if (object) {
      addObject(object, type);
    }
  }

  async function addImage(file) {
    const source = await readImageFile(file);

    const image =
      await FabricImage.fromURL(source);

    const scale = Math.min(
      dimensions.width * 0.65 / image.width,
      dimensions.height * 0.65 / image.height,
      1
    );

    image.scale(scale);

    addObject(image, file.name);
  }

  function updateSelected(properties) {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject();

    if (!object) return;

    object.set(properties);
    object.setCoords();

    canvas.requestRenderAll();
    saveHistory();
  }

  function deleteSelected() {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const objects = canvas.getActiveObjects();

    loadingRef.current = true;

    canvas.discardActiveObject();

    objects.forEach((object) =>
      canvas.remove(object)
    );

    loadingRef.current = false;

    canvas.requestRenderAll();
    saveHistory();
  }

  async function duplicateSelected() {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject();

    if (
      !object ||
      object.type === "activeselection"
    ) {
      return;
    }

    const cloned = await object.clone();

    cloned.set({
      id: crypto.randomUUID(),
      name: `${object.name || "Object"} copy`,
      left: object.left + 10,
      top: object.top + 10,
    });

    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.requestRenderAll();

    saveHistory();
  }

  function selectLayer(id) {
    const canvas = canvasRef.current;

    const object = canvas?.getObjects().find(
      (item) => item.id === id
    );

    if (!object) return;

    canvas.setActiveObject(object);
    canvas.requestRenderAll();

    syncCanvas();
  }

  function moveLayer(direction) {
    const canvas = canvasRef.current;
    const object = canvas?.getActiveObject();

    if (!object) return;

    if (direction === "forward") {
      canvas.bringObjectForward(object);
    } else {
      canvas.sendObjectBackwards(object);
    }

    canvas.requestRenderAll();
    saveHistory();
  }

  function changeBackground(color) {
    const canvas = canvasRef.current;

    if (!canvas) return;

    canvas.backgroundColor = color;
    canvas.requestRenderAll();

    saveHistory();
  }

  async function restoreHistory(index) {
    const canvas = canvasRef.current;

    if (
      !canvas ||
      restoringRef.current ||
      index < 0 ||
      index >= historyRef.current.length
    ) {
      return;
    }

    restoringRef.current = true;

    try {
      canvas.discardActiveObject();

      await canvas.loadFromJSON(
        historyRef.current[index]
      );

      historyIndexRef.current = index;

      canvas.requestRenderAll();
    } finally {
      restoringRef.current = false;
      syncCanvas();
    }
  }

  function undo() {
    return restoreHistory(
      historyIndexRef.current - 1
    );
  }

  function redo() {
    return restoreHistory(
      historyIndexRef.current + 1
    );
  }

  function changeZoom(value) {
    setZoom(
      Math.max(25, Math.min(300, value))
    );
  }

  async function loadArtwork(json) {
    const canvas = canvasRef.current;

    if (!canvas || !json) return;

    loadingRef.current = true;

    try {
      canvas.discardActiveObject();

      await canvas.loadFromJSON(json);

      canvas.getObjects().forEach((object) => {
        if (!object.id) {
          object.id = crypto.randomUUID();
        }

        if (!object.name) {
          object.name = object.type;
        }
      });

      canvas.requestRenderAll();
    } finally {
      loadingRef.current = false;
    }

    saveHistory();
  }

  function exportJSON() {
    return canvasRef.current?.toObject() || {};
  }

  function exportPreview() {
    const canvas = canvasRef.current;

    if (!canvas) return "";

    return canvas.toDataURL({
      format: "png",
      multiplier: Math.min(
        2,
        1200 / Math.max(
          dimensions.totalWidth,
          dimensions.totalHeight
        )
      ),
      enableRetinaScaling: false,
    });
  }

  function clearArtwork() {
    const canvas = canvasRef.current;

    if (!canvas) return;

    loadingRef.current = true;

    canvas.discardActiveObject();
    canvas.clear();
    canvas.backgroundColor = "#FFFFFF";

    loadingRef.current = false;

    canvas.requestRenderAll();
    saveHistory();
  }

  return {
    elementRef,
    canvasRef,
    ready,
    selected,
    layers,
    zoom,
    background,
    validation,
    revision,
    ...historyState,
    addText,
    addShape,
    addImage,
    updateSelected,
    deleteSelected,
    duplicateSelected,
    selectLayer,
    moveLayer,
    changeBackground,
    changeZoom,
    undo,
    redo,
    loadArtwork,
    exportJSON,
    exportPreview,
    clearArtwork,
  };
}