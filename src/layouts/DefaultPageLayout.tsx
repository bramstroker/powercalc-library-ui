import { Box, Container } from "@mui/material";
import { Outlet, useMatch } from "react-router";

import { AppBoundary } from "../components/app/AppBoundary";
import { Footer } from "../components/app/Footer";
import { PageSpinner, useIsChangingPage } from "../components/app/PageSpinner";
import { ScrollToTop } from "../components/app/ScrollToTop";
import { Header } from "../components/header/Header";

export const DefaultPageLayout = () => {
  // Driven by the router rather than a Suspense boundary. A `<Suspense>` wrapping `<Outlet />` makes
  // React Router's route rendering suspend against it, and every prerendered document then ships the
  // fallback inline with the real page in a trailing `<div hidden>` for a `$RC` script to swap in —
  // so anything that does not run JavaScript sees only this spinner.
  const isChangingPage = useIsChangingPage();
  const profile = useMatch("/profiles/:manufacturer/:model");
  const comparison = useMatch("/compare/:group");

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ScrollToTop />

      <Header showCurrency={Boolean(profile || comparison)} />

      <Container
        id="main-content"
        tabIndex={-1}
        component="main"
        maxWidth="lg"
        sx={{ mt: 4, mb: 4, flex: 1 }}
      >
        <AppBoundary>{isChangingPage ? <PageSpinner /> : <Outlet />}</AppBoundary>
      </Container>

      <Footer />
    </Box>
  );
};
