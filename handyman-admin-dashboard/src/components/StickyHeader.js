import React from "react";
import { Col, Container, Row } from "react-bootstrap";
import { useUser } from "../context/UserContext";
import "../styles/StickyHeader.css";

const StickyHeader = ({ pageTitle }) => {
  const { currentUser } = useUser();
  return (
    <header className="sticky-header bg-white py-2 px-4 margin-bottom-4">
      <Container fluid>
        <Row className="align-items-center justify-content-between">
          <Col><h2 className="mb-0">{pageTitle}</h2></Col>
          <Col xs="auto" className="d-flex align-items-center gap-2">
            <span>{currentUser?.firstName}</span>
            <i className="bi bi-person-circle text-secondary" style={{ fontSize: 30 }} aria-hidden="true" />
          </Col>
        </Row>
      </Container>
    </header>
  );
};

export default StickyHeader;
