import React from "react";
import { Alert, Badge, Col, Modal, Row, Spinner } from "react-bootstrap";
import useApi from "../useApi";
import { categoryName } from "../constants/jobCategories";
import { VERIFICATION } from "../utils/people";

const Detail = ({ label, children }) => (
  <Col md={6} className="mb-3">
    <div className="small text-muted">{label}</div>
    <div className="fw-semibold">{children || "Not provided"}</div>
  </Col>
);

/** A handyman's skills and track record. Their ID documents are only on the verification page. */
export default function ProviderProfileModal({ handymanId, onHide }) {
  const { data, error } = useApi(`/admin/handymen/${handymanId}`);
  const profile = data?.profile;
  return (
    <Modal show onHide={onHide} size="lg" centered>
      <Modal.Header closeButton><Modal.Title>{data?.name || "Handyman"}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error.message}</Alert>}
        {!data && !error && <Spinner animation="border" role="status" />}
        {data && (
          <>
            <div className="d-flex flex-wrap gap-2 mb-4">
              <Badge bg={VERIFICATION[profile.verification].bg} text={VERIFICATION[profile.verification].text}>
                {VERIFICATION[profile.verification].label}
              </Badge>
              <Badge bg={profile.available ? "success" : "secondary"}>
                {profile.available ? "Available" : "Not available"}
              </Badge>
              {data.status !== "active" && <Badge bg="danger">Suspended</Badge>}
            </div>
            <Row>
              <Detail label="Skills">{profile.skills.map(categoryName).join(", ")}</Detail>
              <Detail label="Experience">
                {profile.experienceYears !== null && `${profile.experienceYears} years`}
              </Detail>
              <Detail label="Area">{data.location}</Detail>
              <Detail label="Travels up to">{profile.serviceRadiusKm} km</Detail>
              <Detail label="Current jobs">{data.activeJobs} of {profile.maxActiveJobs}</Detail>
              <Detail label="Completed jobs">{String(data.completedJobs)}</Detail>
              <Detail label="Offers declined">{String(data.declinedJobs)}</Detail>
              <Detail label="Customer rating">
                {profile.ratingCount
                  ? `${profile.rating.toFixed(1)} from ${profile.ratingCount} reviews`
                  : "No reviews yet"}
              </Detail>
              <Detail label="Certificate">{data.hasCertificate && "Uploaded"}</Detail>
              <Detail label="About"><span className="fw-normal">{profile.bio || "Not provided"}</span></Detail>
            </Row>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}
