// Local lint rule for icons (docs/Design-Regeln.md, "Icons: eine Linie"): every icon says its weight, and it is
// the one line (`bold`) or solid (`fill`). Without `weight` Phosphor falls back to the thin `regular` line.

const ALLOWED = new Set(['bold', 'fill']);
/** Names under which a chosen icon is drawn (`const Icon = …; <Icon />`). */
const DYNAMIC = new Set(['Icon', 'Glyph']);

/** All string values an expression can give, as far as they are written down here. */
function literals(node) {
  if (!node) return [];
  if (node.type === 'Literal') return [node.value];
  if (node.type === 'JSXExpressionContainer') return literals(node.expression);
  if (node.type === 'ConditionalExpression') return [...literals(node.consequent), ...literals(node.alternate)];
  if (node.type === 'LogicalExpression') return [...literals(node.left), ...literals(node.right)];
  return [];
}

const iconWeight = {
  meta: {
    type: 'problem',
    docs: { description: 'Icons are drawn as the one bold line or solid, never thinner.' },
    schema: [],
  },
  create(context) {
    const icons = new Set();
    return {
      ImportDeclaration(node) {
        if (!/(^|\/)icons$/.test(node.source.value)) return;
        for (const name of node.specifiers) icons.add(name.local.name);
        for (const name of DYNAMIC) icons.add(name);
      },
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !icons.has(node.name.name)) return;
        const weight = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === 'weight');
        if (!weight) {
          // `{...icon}` may carry the weight; its value is checked where it is written.
          if (node.attributes.some((a) => a.type === 'JSXSpreadAttribute')) return;
          context.report({
            node,
            message: 'Icon ohne `weight` wird zu dünn gezeichnet: weight="bold" (Linie) oder "fill" (Kopf, offener Tab, „ist an“).',
          });
          return;
        }
        if (literals(weight.value).some((value) => !ALLOWED.has(value))) {
          context.report({ node: weight, message: 'Icons gibt es nur als `bold` (Linie) oder `fill` (gefüllt).' });
        }
      },
      Property(node) {
        if (!icons.size || (node.key.name ?? node.key.value) !== 'weight') return;
        if (literals(node.value).some((value) => typeof value === 'string' && !ALLOWED.has(value))) {
          context.report({ node, message: 'Icons gibt es nur als `bold` (Linie) oder `fill` (gefüllt).' });
        }
      },
    };
  },
};

module.exports = {
  meta: { name: 'instant-sticker-icons' },
  rules: { 'icon-weight': iconWeight },
};
