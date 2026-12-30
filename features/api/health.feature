@api
Feature: ShopNest health API

  Background:
    Given User has a configured API client

  @smoke @health
  Scenario: Verify GET /health reports the server is up (happy_path)
    When User sends a request to the "health" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response time should be below "maxResponseTimeMs" ms
