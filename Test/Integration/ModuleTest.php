<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration;

use Magento\Framework\Component\ComponentRegistrar;
use Magento\Framework\Module\ModuleList;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\TestCase;

class ModuleTest extends TestCase
{
    public function testIfModuleIsEnabled(): void
    {
        $moduleList = Bootstrap::getObjectManager()->get(ModuleList::class);
        $this->assertTrue($moduleList->has('Loki_AdminCmsBlock'));
        $this->assertNotNull((new ComponentRegistrar())->getPath(ComponentRegistrar::MODULE, 'Loki_AdminCmsBlock'));
    }
}
