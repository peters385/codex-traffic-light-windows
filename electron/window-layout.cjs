const WINDOW_SAFE_MARGIN = 10;

const SINGLE_PANEL_SIZES = {
  single: { width: 196, height: 142 },
  triple: { width: 204, height: 142 },
};

const MULTI_PANEL_SIZES = {
  single: { width: 196, baseHeight: 54, panelHeight: 78 },
  triple: { width: 204, baseHeight: 54, panelHeight: 78 },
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
    width: card.width + WINDOW_SAFE_MARGIN * 2,
    height:
      card.baseHeight +
      card.panelHeight * normalizedPanelCount +
      WINDOW_SAFE_MARGIN * 2,
  };
}

module.exports = {
  getWindowSize,
  MULTI_PANEL_SIZES,
  SINGLE_PANEL_SIZES,
  WINDOW_SAFE_MARGIN,
};
