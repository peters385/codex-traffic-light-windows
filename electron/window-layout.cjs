const WINDOW_SAFE_MARGIN = 10;

const SINGLE_PANEL_SIZES = {
  single: { width: 196, height: 180 },
  triple: { width: 204, height: 286 },
};

const MULTI_PANEL_SIZES = {
  single: { baseWidth: 24, panelWidth: 166, height: 122 },
  triple: { baseWidth: 24, panelWidth: 228, height: 122 },
};

function getWindowSize(style, panelCount) {
  const normalizedStyle = style === "single" ? "single" : "triple";
  const normalizedPanelCount = Math.min(Math.max(Number(panelCount) || 1, 1), 3);

  if (normalizedPanelCount === 1) {
    const card = SINGLE_PANEL_SIZES[normalizedStyle];
    return {
      width: card.width + WINDOW_SAFE_MARGIN * 2,
      height: card.height + WINDOW_SAFE_MARGIN * 2,
    };
  }

  const card = MULTI_PANEL_SIZES[normalizedStyle];
  return {
    width:
      card.baseWidth +
      card.panelWidth * normalizedPanelCount +
      WINDOW_SAFE_MARGIN * 2,
    height: card.height + WINDOW_SAFE_MARGIN * 2,
  };
}

module.exports = {
  getWindowSize,
  MULTI_PANEL_SIZES,
  SINGLE_PANEL_SIZES,
  WINDOW_SAFE_MARGIN,
};
