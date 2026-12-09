<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration;

use Magento\Framework\Component\ComponentRegistrar;
use Magento\Framework\Module\ModuleList;
use Magento\TestFramework\Helper\Bootstrap;
use PHPUnit\Framework\TestCase;

class ModuleTest extends TestCase
{
    public function testIfModuleIsEnabled(): void
    {
        $moduleList = Bootstrap::getObjectManager()->get(ModuleList::class);
        $this->assertTrue($moduleList->has('Loki_AdminCmsPage'));
        $this->assertNotNull((new ComponentRegistrar())->getPath(ComponentRegistrar::MODULE, 'Loki_AdminCmsPage'));
    }
}
