@api
Feature: ShopNest authentication API

  Background:
    Given User has a configured API client

  @smoke @auth
  Scenario: Verify POST /auth/login returns a token for valid credentials (happy_path)
    When User sends a request to the "login" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response body field "token" should be present
    And the response body should match the JSON schema "responseSchema"

  @auth
  Scenario: Verify POST /auth/login rejects a wrong password (negative)
    When User sends a request to the "login" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response body field "error" should equal "expectedError"

  @auth
  Scenario: Verify POST /auth/login rejects a missing password (mandatory_field)
    When User sends a request to the "login" endpoint using test data
    Then the response status code should be "expectedStatusCode"
    And the response body field "error" should equal "expectedError"
