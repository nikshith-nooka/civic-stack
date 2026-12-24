import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("draft", "routes/draft.tsx"),
  route("cases", "routes/cases.tsx"),
  route("cases/:id", "routes/case.tsx"),
  route("cases/:id/appeal", "routes/appeal.tsx"),
  route("act", "routes/act.tsx"),
  route("act/:unit", "routes/act-unit.tsx"),
  route("about", "routes/about.tsx"),
  route("_ui", "routes/ui-demo.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
