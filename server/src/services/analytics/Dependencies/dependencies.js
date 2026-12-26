import clientRepository from "../../client/repository/ClientRepository.js";
import processorContainer from "../../processor/Dependencies/dependencies.js";
import authContainer from "../../auth/Dependencies/dependencies.js";

import { AnalyticsService } from "../services/analyticsService.js";
import { AnalyticsController } from "../controller/analyticsController.js";

/**
 * Container initializer for the Analytics module.
 * Provides consistent access to repositories, services and controllers.
 */
class Container {
  /**
   * Initializes Analytics module by wiring repositories, services, controllers.
   * @returns {Object} Initialized repositories, services, controllers.
   */
  static init() {

    // 1. Create repositories
    const repositories = {
      clientRepository,
      metricsRepository: processorContainer.repositories.metricsRepository,
    };

    // 2. Create services
    const analyticsService = new AnalyticsService(
      repositories.metricsRepository,
    );

    // register services
    const services = {
      analyticsService,
      authService: authContainer.services && authContainer.services.authService,
    };

    // 3. Create controllers
    const analyticsController = new AnalyticsController({
      analyticsService: services.analyticsService,
      authService: services.authService,
      clientRepository: repositories.clientRepository,
    });

    // register controllers
    const controllers = {
      analyticsController,
    };

    // 4. Expose dependencies
    return { repositories, services, controllers };
  }
}

const initialized = Container.init();
export { Container };
export default initialized;
