// Local lint rules for sheets and modals (docs/Design-Regeln.md, "Sheets").
// They run with `npx expo lint`, so every pull request checks them.

const SHEET_ELEMENTS = new Set(['BottomSheet', 'SheetModal', 'ToolSheet']);
const SCROLL_ELEMENTS = new Set(['ScrollView', 'FlatList', 'SectionList']);
/** Folders whose components all live inside a sheet (editor tools, share sheet). */
const SHEET_FOLDERS = [/[\\/]components[\\/]EditorScreen[\\/]/, /[\\/]components[\\/]share[\\/]/];

function elementName(node) {
  const n = node.name;
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') return n.property.name; // Animated.ScrollView
  return null;
}

function attr(node, name) {
  return node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === name);
}

/** `horizontal` or `horizontal={true}`. */
function isHorizontal(node) {
  const a = attr(node, 'horizontal');
  if (!a) return false;
  if (a.value == null) return true;
  return !(a.value.type === 'JSXExpressionContainer' && a.value.expression.type === 'Literal' && a.value.expression.value === false);
}

const modalEdgeToEdge = {
  meta: {
    type: 'problem',
    docs: { description: 'Every Modal draws edge to edge, so sheets inside can clear the navigation bar.' },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (elementName(node) !== 'Modal' || node.name.type !== 'JSXIdentifier') return;
        for (const prop of ['statusBarTranslucent', 'navigationBarTranslucent']) {
          if (!attr(node, prop)) {
            context.report({
              node,
              message: `<Modal> braucht \`${prop}\` (und einen SafeAreaProvider darin). Für Sheets SheetModal aus src/components/ui verwenden.`,
            });
          }
        }
      },
    };
  },
};

const sheetNoScroll = {
  meta: {
    type: 'problem',
    docs: { description: 'Sheets grow with their content and never scroll vertically or cap their height.' },
    schema: [],
  },
  create(context) {
    const file = context.filename ?? context.getFilename();
    // Whole file counts as sheet content: sheet folders and *Sheet.tsx components.
    const sheetFile = SHEET_FOLDERS.some((re) => re.test(file)) || /Sheet\.tsx$/.test(file);
    const insideSheet = (node) => {
      for (let p = node.parent; p; p = p.parent) {
        if (p.type === 'JSXElement' && SHEET_ELEMENTS.has(elementName(p.openingElement))) return true;
      }
      return false;
    };
    return {
      JSXOpeningElement(node) {
        if (!SCROLL_ELEMENTS.has(elementName(node)) || isHorizontal(node)) return;
        if (!sheetFile && !insideSheet(node.parent)) return;
        context.report({
          node,
          message: 'Sheets scrollen nicht: Inhalt so bauen, dass das Sheet nach oben wächst (horizontal scrollen ist erlaubt).',
        });
      },
      Property(node) {
        const key = node.key && (node.key.name ?? node.key.value);
        if (key !== 'maxHeight' || (!sheetFile && !insideSheet(node))) return;
        context.report({ node, message: 'Sheets haben keine maxHeight: sie wachsen mit ihrem Inhalt.' });
      },
    };
  },
};

const PERCENT_INSET_KEYS = new Set(['top', 'bottom', 'left', 'right']);

const sheetNoPercentInset = {
  meta: {
    type: 'problem',
    docs: { description: 'No percentage top/bottom/left/right in sheets: React Native resolves them against the size minus padding.' },
    schema: [],
  },
  create(context) {
    const file = context.filename ?? context.getFilename();
    if (!SHEET_FOLDERS.some((re) => re.test(file)) && !/Sheet\.tsx$/.test(file)) return {};
    return {
      Property(node) {
        const key = node.key && (node.key.name ?? node.key.value);
        if (!PERCENT_INSET_KEYS.has(key)) return;
        if (node.value.type !== 'Literal' || typeof node.value.value !== 'string' || !node.value.value.endsWith('%')) return;
        context.report({
          node,
          message: `Kein \`${key}: '…%'\` in Sheets: Prozent zählt ohne Padding, so verdeckt z. B. der Füller den unteren Inhalt. Feste Werte verwenden.`,
        });
      },
    };
  },
};

module.exports = {
  meta: { name: 'instant-sticker-sheets' },
  rules: {
    'modal-edge-to-edge': modalEdgeToEdge,
    'sheet-no-scroll': sheetNoScroll,
    'sheet-no-percent-inset': sheetNoPercentInset,
  },
};
