const createElement = (type, props, ...children) => {
  const { key = null, ...rest } = props ?? {};
  return { type, key, props: { ...rest, children } };
};

const isTextElement = (element) => {
  return typeof element === "string" || typeof element === "number";
};

const isEventProp = (key) => key.startsWith("on");

const handleProps = (key, value, dom, oldValue) => {
  if (isEventProp(key)) {
    const eventName = key.slice(2).toLowerCase();
    if (oldValue) {
      dom.removeEventListener(eventName, oldValue);
    }
    if (value) {
      dom.addEventListener(eventName, value);
    }
  } else {
    dom[key] = value;
  }
};

const createDom = (element) => {
  if (isTextElement(element)) {
    return document.createTextNode(element);
  }

  const dom = document.createElement(element.type);

  Object.entries(element.props).forEach(([key, value]) => {
    if (key === "children")
      value.forEach((child) => dom.appendChild(createDom(child)));
    else handleProps(key, value, dom);
  });

  return dom;
};

const reconcileChildren = (parentDom, oldChildren, newChildren) => {
  const oldDoms = Array.from(parentDom.childNodes);
  const mapChildren = mapOldChildren(oldChildren);

  for (let i = newChildren.length - 1; i >= 0; i--) {
    const oldIndex = findOldIndex(newChildren[i], mapChildren);
    reconcile(
      parentDom,
      oldIndex !== -1 ? oldChildren[oldIndex] : null,
      newChildren[i],
      i,
      oldIndex !== -1 ? oldDoms[oldIndex] : null
    );
  }
  return newChildren;
};

const mapOldChildren = (oldChildren) => {
  const oldChildrenMap = new Map();
  oldChildren.forEach((child, index) => {
    if (!isTextElement(child) && child.key !== null)
      oldChildrenMap.set(child.key, {
        element: child,
        index,
      });
  });
  return oldChildrenMap;
};

const findOldIndex = (newChild, oldChildrenMap) => {
  if (isTextElement(newChild) || newChild.key === null) {
    return -1;
  }

  return oldChildrenMap.get(newChild.key)?.index ?? -1;
};

const updateProps = (dom, oldProps, newProps) => {
  Object.entries(oldProps).forEach(([key, value]) => {
    if (key === "children") return;

    if (!(key in newProps)) {
      handleProps(key, null, dom, value);
    } else if (newProps[key] !== value) {
      handleProps(key, newProps[key], dom, value);
    }
  });
  Object.entries(newProps).forEach(([key, value]) => {
    if (!(key in oldProps)) {
      handleProps(key, value, dom);
    }
  });
  return newProps;
};

const resolveElement = (element) => {
  if (isTextElement(element)) return element;

  if (typeof element.type === "function")
    return resolveElement(element.type(element.props));

  return {
    ...element,
    props: {
      ...element.props,
      children: [...element.props.children.map(resolveElement)],
    },
  };
};

const moveDom = (parentDom, dom, index) => {
  const referenceDom = parentDom.childNodes[index] ?? null;

  if (referenceDom !== dom) {
    parentDom.insertBefore(dom, referenceDom);
  }
};


const reconcile = (parentDom, currentElement, newElement, index, currentDom) => {
  if (currentElement === null) {
    if (newElement === null) return null;

    const dom = isTextElement(newElement)
      ? document.createTextNode(newElement)
      : createDom(newElement);

    parentDom.insertBefore(dom, parentDom.childNodes[index] ?? null);
    return newElement;
  }

  if (newElement === null) {
    parentDom.removeChild(currentDom);
    return newElement;
  }

  if (isTextElement(currentElement) && isTextElement(newElement)) {
    currentDom.textContent = newElement;
    return newElement;
  }

  if (isTextElement(currentElement)) {
    const dom = createDom(newElement);
    parentDom.replaceChild(dom, currentDom);
    return newElement;
  }

  if (isTextElement(newElement)) {
    const dom = document.createTextNode(newElement);
    parentDom.replaceChild(dom, currentDom);
    return newElement;
  }

  if (currentElement.type !== newElement.type) {
    const dom = createDom(newElement);
    parentDom.replaceChild(dom, currentDom);
    return newElement;
  }

  reconcileChildren(
    currentDom,
    currentElement.props.children ?? [],
    newElement.props.children ?? [],
  );

  updateProps(currentDom, currentElement.props, newElement.props);

  moveDom(parentDom, currentDom, index);

  return newElement;
};

let currentElement = null;
const render = (element, container) => {
  const resolvedElement = resolveElement(element);

  currentElement = reconcile(container, currentElement, resolvedElement, 0, null);
};

let reversed = false;

const App = () =>
  createElement(
    "div",
    null,
    createElement(
      "button",
      {
        onClick: () => {
          reversed = !reversed;
          render(createElement(App, null), react);
        },
      },
      "Reverse order",
    ),
    createElement(
      "ul",
      null,
      ...(reversed
        ? [
          createElement("li", { key: "C" }, "C"),
          createElement("li", { key: "A" }, "A"),
          createElement("li", { key: "B" }, "B"),
        ]
        : [
          createElement("li", { key: "A" }, "A"),
          createElement("li", { key: "B" }, "B"),
          createElement("li", { key: "C" }, "C"),
        ]),
    ),
  );

const react = document.getElementById("react");

render(createElement(App, null), react);